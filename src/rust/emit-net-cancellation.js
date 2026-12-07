import { emitBytesValue } from "./emit-byte-ranges.js";

const read = `let mut bytes = vec![0_u8; 8192];
  let result = loop {
    ${checkCancellation()}
    match std::io::Read::read(socket, &mut bytes) {
      Ok(0) => break Ok(None),
      Ok(count) => {
        bytes.truncate(count);
        break Ok(Some(${emitBytesValue("bytes")}));
      }
      ${retry()}
    }
  };`;

const write = `let bytes = bytes.borrow();
  let mut remaining = bytes.as_slice();
  let result = loop {
    ${checkCancellation()}
    if remaining.is_empty() { break Ok(()); }
    match std::io::Write::write(socket, remaining) {
      Ok(0) => break Err("socket wrote zero bytes".to_string()),
      Ok(count) => remaining = &remaining[count..],
      ${retry()}
    }
  };`;

function checkCancellation() {
  return "if let Some(reason) = token.get() { break Err(reason.clone()); }";
}

function retry() {
  return `Err(error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
    Err(error) if error.kind() == std::io::ErrorKind::WouldBlock =>
      std::thread::sleep(std::time::Duration::from_millis(5)),
    Err(error) => break Err(error.to_string()),`;
}

export function emitCancellableSocket(name, open, second, third, checked, fail) {
  const isWrite = name === "writeWithCancellation";
  return `{ ${open}
    ${isWrite ? `let bytes = ${second};` : ""}
    let token = ${isWrite ? third : second};
    if let Some(reason) = token.get() { ${fail("reason")} }
    ${checked("socket.set_nonblocking(true)")};
    ${isWrite ? write : read}
    ${checked("socket.set_nonblocking(false)")};
    result.unwrap_or_else(|error| { ${fail("error")} })
  }`;
}
