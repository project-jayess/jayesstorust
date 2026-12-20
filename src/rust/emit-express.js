import { expressHandlerParameters } from "../stdlib/express-handlers.js";
import { emitExpressLayer } from "./emit-express-layer.js";
import { emitExpressListen } from "./emit-express-listen.js";
import { emitExpressContext } from "./emit-express-context.js";
import { emitExpressMiddleware } from "./emit-express-middleware.js";
import { emitHttpRequestField } from "./emit-http-request-fields.js";
import { emitHttpResponse } from "./emit-http-response.js";
import { emitHttpSend } from "./emit-http-send.js";
import { emitHttpShortcut } from "./emit-http-shortcuts.js";
import { emitHttpStatic } from "./emit-http-static.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitAggregate } from "./emit-object.js";
import { rustType } from "./value-types.js";
import { functionType } from "../semantic/value-types.js";
import { uploadDefaults } from "../stdlib/express-upload.js";
import { emitThrow } from "./emit-exceptions.js";

export function emitExpress(operation, args, types) {
  if (operation === "express.create" || operation === "express.router") {
    return "crate::ExpressAppHandle::new(crate::ExpressApplication::new())";
  }
  if (operation === "express.json") return "crate::ExpressBodyParser::Json";
  if (operation === "express.urlencoded") return "crate::ExpressBodyParser::Form";
  if (operation === "express.serveStatic") return emitStatic(args, types);
  if (operation === "express.multipart") return emitUploadConfiguration(args);
  if (operation === "express.bodyJson") return emitJsonAccess("json.parse", [emitHttpRequestField("http.serverRequest.bodyText", args)]);
  if (operation === "express.request.get") return emitHttpRequestField("http.serverRequest.header", args);
  if (operation.startsWith("express.context.")) return emitExpressContext(operation.slice("express.context.".length), args, types);
  if (operation.startsWith("express.middleware.")) return emitExpressMiddleware(operation.slice("express.middleware.".length), args);
  if (operation === "express.session.regenerate") return `(${args[0]}).rotate()`;
  if (operation === "express.session.destroy") return `(${args[0]}).destroy()`;
  if (operation.startsWith("express.reply.")) return emitReply(operation.slice("express.reply.".length), args, types);
  if (operation === "express.app.listen") return emitExpressListen(args, types);
  if (operation === "express.app.close") return `{ let app = ${args[0]};
    let server = app.server.borrow().clone();
    if let Some((server, control)) = server { control.begin(); server.close(); }
  }`;
  return emitExpressLayer(operation.slice("express.app.".length), args, types);
}

function emitUploadConfiguration([directory, options]) {
  const settings = options ?? `(${uploadDefaults.map(([, value]) => `${value}.0_f64`).join(", ")})`;
  return `{ let directory = ${directory}; let options = ${settings};
    crate::express_upload_ingest(&directory, options.0, options.1, options.2, || jayess_uuid::Uuid::new_v4().to_string())
        .unwrap_or_else(|| { ${emitThrow('"Invalid Express multipart directory or limits"')} }) }`;
}

function emitReply(method, args, types) {
  if (method === "stream" || method === "streamText") {
    return emitHttpSend(method === "streamText" ? "http.send.sendTextStream" : "http.send.sendBytesStream", args, types, false);
  }
  if (method === "json" || method === "sendFile") {
    return emitHttpSend(method === "json" ? "http.send.sendJson" : "http.send.sendFile", args, types);
  }
  if (method === "send") return emitHttpSend(types[1] === "bytes" ? "http.send.sendBytes" : "http.send.sendText", args, types);
  if (method === "redirect") {
    if (args.length === 2) return emitHttpShortcut("http.send.redirect", args);
    const [response, status, location] = args;
    return `{ let reply = ${response}; let status = ${status}; let location = ${location};
      ${emitHttpShortcut("http.send.redirect", ["reply", "location", "status"])} }`;
  }
  const response = { status: "http.setStatus", set: "http.setHeader", end: "http.end" };
  if (method === "status" || method === "set") {
    return `{ let reply = ${args[0]}; ${emitHttpResponse(response[method], ["reply.clone()", ...args.slice(1)], types)} reply }`;
  }
  return emitHttpResponse(response[method], args, types);
}

function emitStatic(args, types) {
  const handler = rustType(functionType(expressHandlerParameters, "null"));
  const raw = emitAggregate([0, 1, 2, 3, 4].map((index) => `input.${index}.clone()`));
  return `{
    let serve = ${emitHttpStatic(args, types, true)};
    std::rc::Rc::new(move |request: crate::ExpressInput, response| {
      let raw = { let input = request.borrow(); ${raw} };
      serve(raw, response);
    }) as ${handler}
  }`;
}
