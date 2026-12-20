import { emitDeferredLocalTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate, readField } from "./emit-object.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { emitLocalWorker } from "./emit-local-worker.js";
import { emitHttpTls } from "./emit-http-tls.js";

export function emitHttpRequest(operation, args, type) {
  const types = new Map(type.fields);
  const read = (name, fallback) => {
    const index = type.fields.findIndex(([key]) => key === name);
    return index < 0 ? fallback : readField("options", { index, type: types.get(name) });
  };
  const fail = (value) => emitThrow(`format!("${operation}: {}", ${value})`);
  const checked = (expression) => `${expression}.unwrap_or_else(|error| { ${fail("error")} })`;
  const timed = operation.includes("WithTimeout");
  const cancelled = operation.endsWith("Cancellation");
  const controlled = cancelled || timed;
  const perform = checked("crate::jayess_http_request(config, request)");
  const execute = emitLocalWorker(perform, {
    token: cancelled ? "token" : undefined,
    limit: controlled ? "timeout" : undefined,
    fail,
    timeoutMessage: "request timed out",
  });
  return emitDeferredLocalTask(args, ([options, control, extra]) => `{
    let options = ${options};
    ${cancelled ? `let token = ${timed ? extra : control};
      if let Some(reason) = token.get() { ${fail("reason")} }` : ""}
    let url = ${read("url")};
    if !(url.starts_with("http://") || url.starts_with("https://")) { ${fail('"expected an HTTP or HTTPS URL"')} }
    let method = ${read("method", 'std::rc::Rc::<str>::from("GET")')};
    let milliseconds = |value: f64| {
      if value.fract() != 0.0 || value < 0.0 || value >= u64::MAX as f64 {
        ${fail('"expected a whole nonnegative timeout in milliseconds"')}
      }
      value
    };
    let timeout = milliseconds(${read("timeoutMillis", "0.0")});
    ${timed ? `let limit = milliseconds(${control});
      if limit == 0.0 { ${fail('"request timed out"')} }
      let timeout = if timeout == 0.0 { limit } else { timeout.min(limit) };` : ""}
    ${emitHttpTls(read("tls"), types.get("tls"), checked, fail)}
    let config = crate::jayess_http_agent_config(tls, (timeout > 0.0).then(|| std::time::Duration::from_millis(timeout as u64)));
    let request = jayess_ureq::http::Request::builder().method(method.as_ref()).uri(url.as_ref());
    ${types.has("headers") ? `let request = { let input = ${read("headers")};
      ${emitStringPairs(types.get("headers"))}
      pairs.iter().fold(request, |request, (key, value)| request.header(key.as_ref(), value.as_ref()))
    };` : ""}
    let body = ${read("body", 'std::rc::Rc::<str>::from("")')};
    let body = ${types.get("body") === "bytes" ? "body.borrow().clone()" : "body.as_bytes().to_vec()"};
    let request = ${checked("request.body(body)")};
    let (status, headers, body) = ${execute};
    let headers = headers.into_iter().map(|(name, value)|
      (std::rc::Rc::<str>::from(name), std::rc::Rc::<str>::from(value))).collect::<std::collections::BTreeMap<_, _>>();
    ${emitAggregate(["f64::from(status)", "std::rc::Rc::new(std::cell::RefCell::new(headers))", emitBytesValue("body")])}
  }`);
}
