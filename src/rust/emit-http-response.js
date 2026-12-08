import { emitThrow } from "./emit-exceptions.js";

export function emitHttpResponse(operation, [first, second, third], types) {
  if (operation === "http.getStatus") return `{
    let reply = ${first};
    let status = reply.borrow().0;
    f64::from(status)
  }`;
  const fail = (reason) => emitThrow(`"${operation}: ${reason}"`);
  const setup = `let response = ${first};
    ${second === undefined ? "" : `let value = ${second};`}
    ${third === undefined ? "" : `let header_value = ${third};`}
    let mut response = response.borrow_mut();
    if response.3 { ${fail("response has ended")} }`;
  let action;
  if (operation === "http.setStatus") {
    action = `if value.fract() != 0.0 || !(200.0..=599.0).contains(&value) { ${fail("invalid final status")} }
      response.0 = value as u16;`;
  } else if (operation === "http.setHeader") {
    action = `let name = value.to_ascii_lowercase();
      if name.is_empty() || matches!(name.as_str(), "content-length" | "transfer-encoding") ||
        !name.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"!#$%&'*+-.^_\\x60|~".contains(&byte)) ||
        !header_value.bytes().all(|byte| matches!(byte, b'\\t' | b' '..=b'~')) {
        ${fail("invalid or reserved response header")}
      }
      response.1.insert(name, header_value.to_string());`;
  } else {
    const body = types[1] === "bytes" ? "value.borrow()" : "value.as_bytes()";
    action = `${second === undefined ? "" : `response.2.extend_from_slice(&${body}[..]);`}
      ${operation === "http.end" ? "response.3 = true;" : ""}`;
  }
  return `{ ${setup} ${action} }`;
}
