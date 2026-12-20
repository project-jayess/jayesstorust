import { nullable, recordType } from "../semantic/value-types.js";
import { emitAsyncWait } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitHttpSend } from "./emit-http-send.js";
import { emitHttpShortcut } from "./emit-http-shortcuts.js";
import { emitMime } from "./emit-mime.js";
import { emitAggregate, readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { httpHandlerType, stringLiteral } from "./value-types.js";
import { httpStaticPathRuntime } from "./http-static-path-runtime.js";

export function emitHttpStatic([root, options], [, type], fallthrough = false) {
  const field = (name, fallback) => {
    const index = type?.fields.findIndex(([key]) => key === name) ?? -1;
    if (index < 0 || type.fields[index][1] === "null") return fallback;
    const fieldType = type.fields[index][1];
    const value = readField("options", { index, type: fieldType });
    return name === "cacheControl" ? convertValue(value, fieldType, nullable("string")) : value;
  };
  const fail = (message, status) => emitHttpSend("http.send.sendText",
    ["response", stringLiteral(message), emitAggregate([`${status}.0_f64`])],
    ["httpReply", "string", recordType([["status", "number"]])]);
  const missing = fallthrough ? "" : emitHttpShortcut("http.send.notFound", ["response"]);
  const stream = emitHttpSend("http.send.sendBytesStream",
    ["response", "file", emitAggregate(["content_type"])],
    ["httpReply", "fileReadStream", recordType([["contentType", "string"]])]);
  const rootError = emitThrow('format!("http.serveStatic: {}", error)');
  return `{
    let root = ${root};
    ${options === undefined ? "" : `let options = ${options};`}
    let index = ${field("index", stringLiteral("index.html"))};
    let cache: Option<std::rc::Rc<str>> = ${field("cacheControl", "None")};
    ${httpStaticPathRuntime}
    if !safe_static_component(&index) || index.contains(['/', '%']) {
      ${emitThrow('"http.serveStatic: expected a single index filename"')}
    }
    if cache.as_ref().is_some_and(|value| !value.bytes().all(|byte| matches!(byte, b'\\t' | b' '..=b'~'))) {
      ${emitThrow('"http.serveStatic: invalid cacheControl value"')}
    }
    let root = jayess_cap_std::fs::Dir::open_ambient_dir(root.as_ref(), jayess_cap_std::ambient_authority())
      .unwrap_or_else(|error| { ${rootError} });
    let callback: ${httpHandlerType} = std::rc::Rc::new(move |request, response| {
      let (method, target) = { let request = request.borrow(); (request.0.clone(), request.1.clone()) };
      if !matches!(method.as_ref(), "GET" | "HEAD") { ${missing} return; }
      let Some(mut path) = static_relative_path(&target) else { ${fail("Invalid path", 400)} return; };
      if root.is_dir(&path) {
        if index.is_empty() { ${missing} return; }
        path.push(index.as_ref());
      }
      if !root.is_file(&path) { ${missing} return; }
      let file = match root.open(&path) {
        Ok(file) => file,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => { ${missing} return; }
        Err(_) => { ${fail("File read failed", 500)} return; }
      };
      if !file.metadata().is_ok_and(|metadata| metadata.is_file()) { ${missing} return; }
      if let Some(cache) = &cache {
        let mut state = response.borrow_mut();
        if state.3 { return; }
        state.1.insert("cache-control".to_string(), cache.to_string());
      }
      let content_type = ${emitMime("mime.lookup", "path.to_string_lossy()")};
      let file = std::rc::Rc::new(std::cell::RefCell::new(Some(file.into_std())));
      ${emitAsyncWait(stream, "http.serveStatic")};
    });
    callback
  }`;
}
