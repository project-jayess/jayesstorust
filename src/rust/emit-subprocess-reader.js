import { subprocessControlType, subprocessCursorType } from "./subprocess-stream-types.js";

// Keep the offset shared by direct reads and HTTP readers of the same handle.
export const subprocessRead = `
  fn read_subprocess<T>(
    cursor: &${subprocessCursorType}, limit: usize, consume: impl FnOnce(&[u8]) -> T,
  ) -> std::io::Result<T> {
    if limit == 0 { return Ok(consume(&[])); }
    let mut cursor = cursor.lock().unwrap();
    let (buffer, offset) = &mut *cursor;
    let state = buffer.0.lock().unwrap();
    let state = buffer.1.wait_while(state, |state| state.0.len() == *offset && state.1.is_none()).unwrap();
    let end = state.0.len().min(offset.saturating_add(limit));
    if end == *offset {
      if let Some(Err(error)) = &state.1 { return Err(std::io::Error::other(error.clone())); }
    }
    let result = consume(&state.0[*offset..end]);
    *offset = end;
    Ok(result)
  }
`;

export function emitSubprocessReader(stream) {
  return `{
    ${subprocessRead}
    struct Reader {
      cursor: ${subprocessCursorType},
      _keepalive: Option<std::sync::Arc<${subprocessControlType}>>,
    }
    impl std::io::Read for Reader {
      fn read(&mut self, output: &mut [u8]) -> std::io::Result<usize> {
        read_subprocess(&self.cursor, output.len(), |bytes| {
          output[..bytes.len()].copy_from_slice(bytes);
          bytes.len()
        })
      }
    }
    Reader { cursor: ${stream}.0.clone(), _keepalive: ${stream}.1.upgrade() }
  }`;
}
