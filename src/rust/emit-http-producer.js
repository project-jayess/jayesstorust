import { emitAsyncWait } from "./emit-async-task.js";

export function emitHttpProducer(name, type) {
  const bytes = type === "bytes" ? "value.borrow().clone()" : "value.as_bytes().to_vec()";
  return `{
    struct ProducerReader<F> {
      next: Option<F>,
      chunk: std::io::Cursor<Vec<u8>>,
    }
    impl<F: FnMut() -> Option<Vec<u8>>> std::io::Read for ProducerReader<F> {
      fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        if buffer.is_empty() { return Ok(0); }
        loop {
          let count = self.chunk.read(buffer)?;
          if count > 0 { return Ok(count); }
          let Some(next) = self.next.as_mut() else { return Ok(0); };
          match next() {
            Some(bytes) => self.chunk = std::io::Cursor::new(bytes),
            None => self.next = None,
          }
        }
      }
    }
    ProducerReader {
      next: Some(move || ${emitAsyncWait("body()", `http.${name} producer`)}.map(|value| ${bytes})),
      chunk: std::io::Cursor::new(Vec::new()),
    }
  }`;
}
