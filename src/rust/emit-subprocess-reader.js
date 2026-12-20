import { subprocessControlType, subprocessCursorType } from "./subprocess-stream-types.js";

function emitSubprocessRead(cancellable) {
  const empty = cancellable ? "Some(consume(&[]))" : "consume(&[])";
  const consumed = cancellable ? "Some(result)" : "result";
  const cancel = cancellable ? "if cancelled() { return Ok(None); }" : "";
  const wait = cancellable ? "wait_timeout(state, std::time::Duration::from_millis(5))" : "wait(state)";
  return `
  fn read_subprocess<T>(
    cursor: &${subprocessCursorType}, limit: usize, consume: impl FnOnce(&[u8]) -> T,
    ${cancellable ? "cancelled: impl Fn() -> bool," : ""}
  ) -> std::io::Result<${cancellable ? "Option<T>" : "T"}> {
    if limit == 0 { return Ok(${empty}); }
    let buffer = cursor.lock().unwrap().0.clone();
    loop {
      let mut position = cursor.lock().unwrap();
      let offset = &mut position.1;
      let state = buffer.0.lock().unwrap();
      ${cancel}
      if state.0.len() == *offset && state.1.is_none() {
        // Keep the buffer locked until the wait starts, and allow other aliases to use the cursor.
        drop(position);
        drop(buffer.1.${wait}.unwrap());
        continue;
      }
      let end = state.0.len().min(offset.saturating_add(limit));
      if end == *offset {
        if let Some(Err(error)) = &state.1 { return Err(std::io::Error::other(error.clone())); }
      }
      let result = consume(&state.0[*offset..end]);
      *offset = end;
      return Ok(${consumed});
    }
  }
`;
}

export const subprocessRead = emitSubprocessRead(false);
export const cancellableSubprocessRead = emitSubprocessRead(true);

export function emitCopySubprocessBytes(cursor, buffer, cancelled = "") {
  return `read_subprocess(${cursor}, ${buffer}.len(), |bytes| {
    ${buffer}[..bytes.len()].copy_from_slice(bytes);
    bytes.len()
  }${cancelled ? `, ${cancelled}` : ""})`;
}

export function emitSubprocessReader(stream) {
  return `{
    ${subprocessRead}
    struct Reader {
      cursor: ${subprocessCursorType},
      _keepalive: Option<std::sync::Arc<${subprocessControlType}>>,
    }
    impl std::io::Read for Reader {
      fn read(&mut self, output: &mut [u8]) -> std::io::Result<usize> {
        ${emitCopySubprocessBytes("&self.cursor", "output")}
      }
    }
    Reader { cursor: ${stream}.0.clone(), _keepalive: ${stream}.1.upgrade() }
  }`;
}
