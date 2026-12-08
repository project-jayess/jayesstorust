import { emitDeferredTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate, readField } from "./emit-object.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { emitControlledWorker } from "./emit-controlled-worker.js";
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
  const perform = `{
    let agent = jayess_ureq::Agent::new_with_config(config);
    let mut response = ${checked("agent.run(request)")};
    let status = f64::from(response.status().as_u16());
    let mut headers = std::collections::BTreeMap::new();
    for (name, value) in response.headers() {
      let value = ${checked("value.to_str()")};
      headers.insert(name.as_str().to_string(), value.to_string());
    }
    let body = ${checked("response.body_mut().read_to_vec()")};
    (status, headers, body)
  }`;
  const execute = controlled ? emitControlledWorker(perform, {
    token: cancelled ? "token" : undefined, limit: "timeout", fail, timeoutMessage: "request timed out",
  }) : `${checked(`crate::JayessWorker::spawn(move || ${perform})`)}.join()
    .unwrap_or_else(|error| std::panic::resume_unwind(error))`;
  return emitDeferredTask(args, ([options, control, extra]) => `{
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
    let config = jayess_ureq::Agent::config_builder().tls_config(tls).http_status_as_error(false).max_redirects(0)
      .proxy(None).timeout_global((timeout > 0.0).then(|| std::time::Duration::from_millis(timeout as u64))).build();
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
    ${emitAggregate(["status", "std::rc::Rc::new(std::cell::RefCell::new(headers))", emitBytesValue("body")])}
  }`);
}
