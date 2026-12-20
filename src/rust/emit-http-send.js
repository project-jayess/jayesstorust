import { emitThrow } from "./emit-exceptions.js";
import { emitHttpResponse } from "./emit-http-response.js";
import { emitJson } from "./emit-json.js";
import { readField } from "./emit-object.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { stringLiteral } from "./value-types.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitMime } from "./emit-mime.js";
import { emitDeferredTask } from "./emit-async-task.js";
import { emitHttpStreamBody } from "./emit-http-stream-body.js";

const contentTypes = {
  sendText: "text/plain; charset=utf-8",
  sendBytes: "application/octet-stream",
  sendJson: "application/json",
  sendTextStream: "text/plain; charset=utf-8",
  sendBytesStream: "application/octet-stream",
};

export function emitHttpSend(operation, args, types, defer = true) {
  if (defer && operation.endsWith("Stream")) {
    return emitDeferredTask(args, (values) => emitBufferedSend(operation, values, types));
  }
  return emitBufferedSend(operation, args, types);
}

function emitBufferedSend(operation, [response, value, options, chunk], [, type, settings]) {
  const name = operation.slice("http.send.".length);
  const file = name === "sendFile";
  const stream = name.endsWith("Stream");
  const body = name === "sendJson" ? emitJson("body", type)
    : file ? emitFilesystem("fs.readBytesSync", ["body.clone()"], "http.sendFile") : "body";
  const bodyType = file || name === "sendBytes" ? "bytes" : "string";
  const defaultContentType = file ? `${emitMime("mime.lookup", "body.clone()")}.to_string()`
    : `"${contentTypes[name]}".to_string()`;
  const field = (name) => {
    const index = settings?.fields.findIndex(([key]) => key === name) ?? -1;
    if (index < 0) return undefined;
    const type = settings.fields[index][1];
    return { type, value: readField("options", { index, type }) };
  };
  const status = field("status");
  const headers = field("headers");
  const contentType = field("contentType");
  const action = (method, args, types = []) => emitHttpResponse(`http.${method}`, ["staged.clone()", ...args], types);
  const setHeader = (key, value) => action("setHeader", [key, value]);
  const ended = emitThrow(`"http.${name}: response has ended"`);
  return `{
    let output = ${response}; let body = ${value};
    ${options === undefined ? "" : `let options = ${options};`}
    let staged = {
      let current = output.borrow();
      if current.3 { ${ended} }
      std::rc::Rc::new(std::cell::RefCell::new((current.0, current.1.clone(), Vec::<u8>::new(), false)))
    };
    ${status ? action("setStatus", [status.value]) : ""}
    ${headers ? `{
      let input = ${headers.value};
      ${emitStringPairs(headers.type)}
      for (header_key, header_text) in pairs.iter() { ${setHeader("header_key.clone()", "header_text.clone()")} }
    }` : ""}
    ${contentType ? setHeader(stringLiteral("content-type"), contentType.value)
      : `staged.borrow_mut().1.entry("content-type".to_string()).or_insert_with(|| ${defaultContentType});`}
    ${stream ? emitHttpStreamBody(chunk, name, type) : action("end", [body], [undefined, bodyType])}
    let mut staged = staged.borrow_mut();
    let mut output = output.borrow_mut();
    output.0 = staged.0;
    output.1 = std::mem::take(&mut staged.1);
    output.2.append(&mut staged.2);
    ${stream ? "output.4 = Some((source, chunk as usize));" : ""}
    output.3 = true;
  }`;
}

