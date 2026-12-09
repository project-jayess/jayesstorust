import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { subprocessBufferType } from "./subprocess-stream-types.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { cancellableSubprocessRead, subprocessRead } from "./emit-subprocess-reader.js";

export const captureSubprocessStream = `
fn capture<R: std::io::Read + Send + 'static>(mut pipe: R, output: ${subprocessBufferType})
    -> std::io::Result<std::thread::JoinHandle<std::io::Result<()>>> {
    std::thread::Builder::new().spawn(move || {
        let mut chunk = [0_u8; 8192];
        loop {
            let result = pipe.read(&mut chunk);
            let mut state = output.0.lock().unwrap();
            match result {
                Ok(0) => { state.1 = Some(Ok(())); }
                Ok(size) => state.0.extend_from_slice(&chunk[..size]),
                Err(ref error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
                Err(ref error) => { state.1 = Some(Err(error.to_string())); }
            }
            output.1.notify_all();
            if state.1.is_some() { return result.map(|_| ()); }
        }
    })
}`;

export function emitReadSubprocessStream(stream, size, { token, operation = "stream.readChunkSync" } = {}) {
  return `{
    ${token ? cancellableSubprocessRead : subprocessRead}
    let stream = ${stream};
    ${emitReadChunkSize(size, operation)}
    let chunk = read_subprocess(&stream.0, size as usize, |bytes| bytes.to_vec()${token ? `, || ${token}.get().is_some()` : ""}).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    ${token ? `let Some(chunk) = chunk else { ${emitThrow(`${token}.get().unwrap()`)} };` : ""}
    ${emitBytesValue("chunk")}
  }`;
}
