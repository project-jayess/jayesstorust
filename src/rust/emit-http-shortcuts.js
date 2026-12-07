import { recordType } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { emitHttpSend } from "./emit-http-send.js";
import { stringLiteral } from "./value-types.js";

export function emitHttpShortcut(operation, [response, value, status]) {
  if (operation === "http.send.notFound") {
    return emitHttpSend("http.send.sendText",
      [response, value ?? stringLiteral("Not Found"), emitAggregate(["404.0_f64"])],
      ["httpReply", "string", recordType([["status", "number"]])]);
  }
  const headers = recordType([["location", "string"]]);
  const options = recordType([["headers", headers], ["status", "number"]]);
  const redirectStatus = `{
    let status: f64 = ${status ?? "302.0_f64"};
    if ![301.0, 302.0, 303.0, 307.0, 308.0].contains(&status) {
      ${emitThrow('"http.redirect: invalid redirect status"')}
    }
    status
  }`;
  return emitHttpSend("http.send.sendText",
    [response, stringLiteral(""), emitAggregate([emitAggregate([value]), redirectStatus])],
    ["httpReply", "string", options]);
}
