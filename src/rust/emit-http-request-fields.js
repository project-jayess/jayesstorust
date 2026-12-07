import { emitBytes } from "./emit-bytes.js";
import { emitThrow } from "./emit-exceptions.js";
import { readField } from "./emit-object.js";
import { emitQuerystring } from "./emit-querystring.js";
import { httpRequest } from "../stdlib/http-server.js";

const stored = (input, field) => {
  const index = httpRequest.fields.findIndex(([name]) => name === field);
  return readField(input, { index, type: httpRequest.fields[index][1] });
};

export function emitHttpRequestField(operation, [request, argument]) {
  const name = operation.slice("http.serverRequest.".length);
  if (["method", "url", "headers", "body", "params"].includes(name)) return stored(request, name);
  if (name === "path") return stored(request, "url");
  if (name === "header") return `{
    let request = ${request}; let name = ${argument};
    let headers = ${stored("request", "headers")};
    let value = headers.borrow().get(name.to_ascii_lowercase().as_str()).cloned();
    value
  }`;
  if (["pathname", "query", "queryParam"].includes(name)) {
    const query = emitQuerystring("querystring.parse", ["query"], ["string"]);
    const result = {
      pathname: "std::rc::Rc::<str>::from(path)",
      query,
      queryParam: `let values = ${query}; let value = values.borrow().get(&key).cloned(); value`,
    }[name];
    return `{
      let request = ${request};
      ${name === "queryParam" ? `let key = ${argument};` : ""}
      let target = ${stored("request", "url")};
      let (path, query) = target.split_once('?').unwrap_or((&target, ""));
      ${result}
    }`;
  }
  const body = stored("request", "body");
  const checked = argument === undefined ? body : `{
    let options = ${argument};
    let maximum: f64 = options.0;
    if maximum.fract() != 0.0 || !(0.0..=9_007_199_254_740_991.0).contains(&maximum) {
      ${emitThrow(`"http.${name}: expected a nonnegative whole maxBytes"`)}
    }
    let bytes = ${body};
    if bytes.borrow().len() as u64 > maximum as u64 {
      ${emitThrow(`"http.${name}: request body exceeds maxBytes"`)}
    }
    bytes
  }`;
  const result = name === "bodyText" ? emitBytes("bytes.toUtf8", [checked], ["bytes"]) : checked;
  return `{ let request = ${request}; ${result} }`;
}
