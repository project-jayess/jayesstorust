export const httpStreamWriter = String.raw`
struct JayessHttpStreamReply {
    status: u16,
    headers: Vec<jayess_tiny_http::Header>,
    reader: JayessHttpStreamReader,
}

struct JayessHttpStreamReader {
    prefix: std::io::Cursor<Vec<u8>>,
    source: JayessHttpRead,
    chunk: usize,
    stopped: std::sync::Arc<std::sync::atomic::AtomicBool>,
}

impl std::io::Read for JayessHttpStreamReader {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        if self.stopped.load(std::sync::atomic::Ordering::Relaxed) { return Ok(0); }
        let count = self.prefix.read(buffer)?;
        if count > 0 || buffer.is_empty() { return Ok(count); }
        self.prefix = Default::default();
        let length = buffer.len().min(self.chunk);
        (self.source)(&mut buffer[..length], &self.stopped)
    }
}

impl JayessHttpStreamReply {
    fn send(self, request: JayessHttpRequest) -> std::io::Result<()> {
        use jayess_tiny_http::{Method, Response, StatusCode};
        let Self { status, headers, reader } = self;
        let version = request.http_version().clone();
        // Keep tiny_http's length calculation for legacy identity responses, including HEAD.
        let identity = version <= (1, 0) || request.headers().iter().find(|header| header.field.equiv("TE"))
            .is_some_and(|header| header.value.as_str().split(',').any(|coding| {
                coding.split(';').next().unwrap_or_default().trim().eq_ignore_ascii_case("identity")
            }));
        if matches!(status, 204 | 304) || (!identity && request.method() == &Method::Head) {
            return request.respond(Response::new(StatusCode(status), headers, std::io::empty(), None, None));
        }
        if identity {
            return request.respond(Response::new(StatusCode(status), headers, reader, None, None));
        }

        let head = Response::new(StatusCode(status), headers, std::io::empty(), None, None);
        let writer = request.into_writer();
        // Let tiny_http serialize the headers. Flush each chunk before pulling more of the source.
        jayess_write_chunked(writer, head, version, reader).or_else(|error| match error.kind() {
            std::io::ErrorKind::BrokenPipe | std::io::ErrorKind::ConnectionAborted |
            std::io::ErrorKind::ConnectionRefused | std::io::ErrorKind::ConnectionReset => Ok(()),
            _ => Err(error),
        })
    }
}

fn jayess_write_chunked(
    mut writer: impl std::io::Write,
    head: jayess_tiny_http::Response<std::io::Empty>,
    version: jayess_tiny_http::HTTPVersion,
    mut body: impl std::io::Read,
) -> std::io::Result<()> {
    head.raw_print(&mut writer, version, &[], true, None)?;
    writer.flush()?;
    let mut buffer = [0; 8192];
    let read = loop {
        match body.read(&mut buffer) {
            Ok(0) => break Ok(()),
            Ok(count) => {
                write!(writer, "{count:x}\r\n")?;
                writer.write_all(&buffer[..count])?;
                writer.write_all(b"\r\n")?;
                writer.flush()?;
            }
            Err(error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(error) => break Err(error),
        }
    };
    read.and(writer.write_all(b"0\r\n\r\n").and_then(|()| writer.flush()))
}
`;
