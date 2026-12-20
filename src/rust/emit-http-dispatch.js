import { emitAggregate } from "./emit-object.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitHttpReceive } from "./emit-http-receive.js";
import { httpReplyGuard } from "./emit-http-reply-guard.js";

export function emitHttpDispatch(open, checked, fail) {
  return `{
    let (request, callback, max_body) = ${emitHttpReceive(open, checked)};
    let method = std::rc::Rc::<str>::from(request.method().as_str());
    let url = std::rc::Rc::<str>::from(request.url());
    let headers = request.headers().iter().map(|header| (
      std::rc::Rc::<str>::from(header.field.as_str().as_str().to_ascii_lowercase()),
      std::rc::Rc::<str>::from(header.value.as_str())
    )).collect::<std::collections::BTreeMap<_, _>>();
    let transport = ${checked("crate::JayessHttpTransport::start(request, max_body)")};
    if let crate::JayessHttpContent::Ready(body) = ${checked("transport.body().await")} {
      let input = ${emitAggregate(["method", "url", "std::rc::Rc::new(std::cell::RefCell::new(headers))", emitBytesValue("body"),
        "std::rc::Rc::new(std::cell::RefCell::new(std::collections::BTreeMap::new()))"])};
      let output = std::rc::Rc::new(std::cell::RefCell::new((200, std::collections::BTreeMap::new(), Vec::new(), false, None, Vec::new())));
      ${httpReplyGuard}
      let reply = DispatchReply(&output);
      let completed = crate::jayess_catch_future(async { callback(input, output.clone()).await }).await;
      let (status, headers, body, stream) = {
        let mut response = output.borrow_mut();
        response.3 = true;
        let headers = std::mem::take(&mut response.1).into_iter().chain(std::mem::take(&mut response.5));
        (response.0, headers, std::mem::take(&mut response.2), response.4.take())
      };
      drop(reply);
      if let Err(error) = completed {
        drop(stream);
        let response = jayess_tiny_http::Response::from_data(Vec::<u8>::new()).with_status_code(500);
        let _ = transport.finish(Some(crate::JayessHttpOutput::Buffered(response))).await;
        std::panic::resume_unwind(error);
      }
      let headers = headers.into_iter().map(|(name, value)| jayess_tiny_http::Header::from_bytes(name, value)
        .unwrap_or_else(|_| { ${fail('"invalid response header"')} })).collect::<Vec<_>>();
      if let Some((source, chunk)) = stream {
        ${checked("transport.stream(status, headers, body, source, chunk).await")};
      } else {
        let mut response = jayess_tiny_http::Response::from_data(body).with_status_code(status);
        for header in headers { response.add_header(header); }
        ${checked("transport.finish(Some(crate::JayessHttpOutput::Buffered(response))).await")};
      }
    } else {
      ${checked("transport.finish(None).await")};
    }
  }`;
}
