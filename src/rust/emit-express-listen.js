import { recordType } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { checkHttpBindOptions } from "./emit-http-server.js";
import { emitHttpServerArguments } from "./emit-http-server-options.js";
import { emitAggregate, readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { expressStopType } from "../stdlib/express-listen.js";

function option(settings, name, fallback, type = "number") {
  const index = settings.fields.findIndex(([key]) => key === name);
  return index === -1 ? fallback : readField("options", { index, type });
}

function duration(settings, name, fallback) {
  return `crate::express_duration(${option(settings, name, fallback)}).unwrap_or_else(|| {
    ${emitThrow(`"${name} must be a nonnegative whole number of milliseconds in range"`)}
  })`;
}

export function emitExpressListen([app, value, ready], [, type, callback]) {
  const options = type === "number" ? emitAggregate(["options"]) : "options";
  const settings = type === "number" ? recordType([["port", "number"]]) : type;
  const max = option(settings, "maxConcurrentRequests", "32.0_f64");
  const handler = duration(settings, "handlerTimeoutMillis", "crate::EXPRESS_HANDLER_TIMEOUT");
  const shutdown = duration(settings, "shutdownTimeoutMillis", "crate::EXPRESS_SHUTDOWN_TIMEOUT");
  const headers = duration(settings, "headerTimeoutMillis", "crate::EXPRESS_HEADER_TIMEOUT");
  const body = duration(settings, "bodyTimeoutMillis", "crate::EXPRESS_BODY_TIMEOUT");
  const fail = (reason) => emitThrow(`format!("express.listen: {}", ${reason})`);
  const checked = (call) => `(${call}).unwrap_or_else(|error| { ${fail("error")} })`;
  const { setup, tls } = emitHttpServerArguments(options, settings);
  const boundPort = "f64::from(server.control.port)";
  const reader = option(settings, "uploads", "", "expressUploads");
  const readyArgs = callback?.parameters.map((type, index) => convertValue(index === 0 ? boundPort : "stop",
    index === 0 ? "number" : expressStopType, type)).join(", ");
  const stop = callback?.parameters.length > 1 ? `let stop: std::rc::Rc<dyn Fn() -> ()> = {
      let server = server.control.clone(); let control = control.clone();
      std::rc::Rc::new(move || {
        control.begin(); server.close();
      })
    };` : "";
  return `{
    let app = ${app}; let options = ${value}; ${ready === undefined ? "" : `let ready = ${ready};`}
    if app.running() { ${emitThrow('"Express app is already listening"')} }
    let concurrency = crate::express_concurrency(${max}).unwrap_or_else(|| {
      ${emitThrow('"maxConcurrentRequests must be a whole number between 1 and 1024"')}
    });
    let handler_timeout = ${handler};
    let uploads = ${reader ? `Some(${reader})` : "None"};
    let control = crate::ExpressShutdown::new(${shutdown});
    let wire = {
      let headers = ${headers}; let body = ${body};
      ${setup}
      ${checkHttpBindOptions(fail)}
      let tls = ${tls ? `{ ${tls} Some(${checked("crate::express_tls(certificate.as_bytes(), private_key.as_bytes())")}) }` : "None"};
      let settings = crate::ExpressWireSettings { maximum: max_body as usize, concurrency, headers, body, drain: control.timeout, uploads };
      ${checked("crate::ExpressWireServer::bind(&host, port as u16, tls, settings)")}
    };
    let mut server = wire;
    let layers = app.layers.borrow().clone();
    let _listening = app.listening(server.control.clone(), control.clone());
    ${stop}
    ${ready === undefined ? "" : `let _ = ready(${readyArgs});`}
    crate::jayess_run_local(Box::pin(crate::express_serve(concurrency, || server.control.listening(), || async {
      if let Some(request) = server.next().await { crate::express_dispatch_request(&layers, request, handler_timeout).await; }
    }, &control, |deadline| crate::jayess_suspend_local(Some(deadline), None))));
    ${checked("server.finish()")};
    0.0_f64
  }`;
}
