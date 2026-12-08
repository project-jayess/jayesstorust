import { emitAggregate } from "./emit-object.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { httpResponseReader } from "./emit-http-stream-response.js";
import { emitHttpReceive } from "./emit-http-receive.js";

export function emitHttpDispatch(open, checked, fail) {
  return `{
    use std::io::Read as _;
    let (mut request, callback, max_body) = ${emitHttpReceive(open, checked)};
    let method = std::rc::Rc::<str>::from(request.method().as_str());
    let url = std::rc::Rc::<str>::from(request.url());
    let headers = request.headers().iter().map(|header| (
      std::rc::Rc::<str>::from(header.field.as_str().as_str().to_ascii_lowercase()),
      std::rc::Rc::<str>::from(header.value.as_str())
    )).collect::<std::collections::BTreeMap<_, _>>();
    let mut body = Vec::new();
    if !request.body_length().is_some_and(|length| length > max_body) {
      let limit = (max_body as u64).saturating_add(1);
      ${checked("request.as_reader().take(limit).read_to_end(&mut body)")};
    }
    if body.len() > max_body || request.body_length().is_some_and(|length| length > max_body) {
      ${checked("request.respond(jayess_tiny_http::Response::empty(413))")};
    } else {
      let input = ${emitAggregate(["method", "url", "std::rc::Rc::new(std::cell::RefCell::new(headers))", emitBytesValue("body"),
        "std::rc::Rc::new(std::cell::RefCell::new(std::collections::BTreeMap::new()))"])};
      let output = std::rc::Rc::new(std::cell::RefCell::new((200, std::collections::BTreeMap::new(), Vec::new(), false, None)));
      let completed = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| callback(input, output.clone())));
      let (status, headers, body, stream) = {
        let mut response = output.borrow_mut();
        response.3 = true;
        (response.0, std::mem::take(&mut response.1), std::mem::take(&mut response.2), response.4.take())
      };
      if let Err(error) = completed {
        let _ = request.respond(jayess_tiny_http::Response::empty(500));
        std::panic::resume_unwind(error);
      }
      ${httpResponseReader}
      for (name, value) in headers {
        let header = jayess_tiny_http::Header::from_bytes(name, value)
          .unwrap_or_else(|_| { ${fail('"invalid response header"')} });
        response.add_header(header);
      }
      ${checked("request.respond(response)")};
    }
  }`;
}
