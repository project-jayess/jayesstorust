export const httpResponseReader = `
  struct ChunkReader {
    source: Box<dyn std::io::Read>,
    chunk: usize,
  }
  impl std::io::Read for ChunkReader {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
      let count = buffer.len().min(self.chunk);
      self.source.read(&mut buffer[..count])
    }
  }
  let size = body.len();
  let (reader, length): (Box<dyn std::io::Read>, _) = match stream {
    Some((source, chunk)) => (Box::new(std::io::Cursor::new(body).chain(ChunkReader { source, chunk })), None),
    None => (Box::new(std::io::Cursor::new(body)), Some(size)),
  };
  let mut response = jayess_tiny_http::Response::new(jayess_tiny_http::StatusCode(status), Vec::new(), reader, length, None);
`;
