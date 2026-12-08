import { emitBytes } from "./emit-bytes.js";
import { emitHttpRequest } from "./emit-http-request.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";
import { readField } from "./emit-object.js";
import { emitHttpServer } from "./emit-http-server.js";
import { emitHttpResponse } from "./emit-http-response.js";
import { emitHttpRequestField } from "./emit-http-request-fields.js";
import { emitHttpSend } from "./emit-http-send.js";
import { emitHttpShortcut } from "./emit-http-shortcuts.js";
import { emitHttpRouting } from "./emit-http-routing.js";
import { emitHttpCompose } from "./emit-http-compose.js";
import { emitHttpStatic } from "./emit-http-static.js";
import { emitHttpSignedCookie } from "./emit-http-signed-cookies.js";

export function emitHttp(operation, args, types) {
  const [input] = args;
  const [type] = types;
  if (operation.startsWith("http.signedCookie.")) return emitHttpSignedCookie(operation, args, types);
  if (operation.startsWith("http.request")) return emitHttpRequest(operation, args, type);
  if (operation.startsWith("http.serverRequest.")) return emitHttpRequestField(operation, args);
  if (operation.startsWith("http.routing.")) return emitHttpRouting(operation, args, types);
  if (operation === "http.compose") return emitHttpCompose(input, type);
  if (operation === "http.serveStatic") return emitHttpStatic(args, types);
  if (operation === "http.send.notFound" || operation === "http.send.redirect") return emitHttpShortcut(operation, args);
  if (operation.startsWith("http.send.")) return emitHttpSend(operation, args, types);
  if (["http.createServer", "http.dispatch", "http.localPort", "http.state", "http.close"].includes(operation)) {
    return emitHttpServer(operation, args, types);
  }
  if (["http.getStatus", "http.setStatus", "http.setHeader", "http.write", "http.end"].includes(operation)) {
    return emitHttpResponse(operation, args, types);
  }
  if (operation === "http.textBody" || operation === "http.bytesBody") return input;
  if (operation === "http.jsonBody") return emitJson(input, type);
  const body = readField(input, { index: 2, type: "bytes" });
  if (operation === "http.bytes") return body;
  const text = emitBytes("bytes.toUtf8", [body], ["bytes"]);
  return operation === "http.json" ? emitJsonAccess("json.parse", [text]) : text;
}
