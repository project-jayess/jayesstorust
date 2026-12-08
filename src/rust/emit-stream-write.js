import { emitThrow } from "./emit-exceptions.js";

export function emitStreamWrite(operation, writer, bytes, { prepare = "", newline = false } = {}) {
  const write = (source) => `std::io::Write::write_all(file, ${source}).unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  });`;
  return `{
    let stream = ${writer};
    ${prepare}
    let mut slot = stream.borrow_mut();
    let Some(file) = slot.as_mut() else { ${emitThrow(`"${operation}: stream is closed"`)} };
    ${write(bytes)}
    ${newline ? write('b"\\n"') : ""}
  }`;
}
