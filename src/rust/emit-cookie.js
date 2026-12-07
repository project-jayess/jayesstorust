import { nullable } from "../semantic/value-types.js";
import { emitCookieOptions } from "./emit-cookie-options.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue } from "./emit-union.js";
import { emitHttpResponse } from "./emit-http-response.js";
import { readField } from "./emit-object.js";
import { stringDictionary } from "../stdlib/string-dictionary.js";
import { stringLiteral } from "./value-types.js";

const validName = String.raw`|name: &str| !name.is_empty() && name.bytes().all(|byte|
  byte.is_ascii_alphanumeric() || b"!#$%&'*+-.^_\x60|~".contains(&byte))`;

const cookiePairs = `let valid_name = ${validName};
  let pairs = header.as_deref().unwrap_or("").split(';').filter_map(|part| {
    let (name, value) = part.split_once('=')?;
    let name = name.trim();
    valid_name(name).then(|| (name, value.trim()))
  });`;

export function emitCookie(operation, [first, second, third, fourth], types) {
  if (operation === "cookie.parse") {
    const header = convertValue(first, types[0], nullable("string"));
    return `{
      let header: Option<std::rc::Rc<str>> = ${header};
      ${cookiePairs}
      let cookies = pairs.map(|(name, value)| (std::rc::Rc::<str>::from(name), std::rc::Rc::<str>::from(value)))
        .collect::<std::collections::BTreeMap<_, _>>();
      std::rc::Rc::new(std::cell::RefCell::new(cookies))
    }`;
  }
  if (operation === "cookie.get") {
    const headers = readField("request", { index: 2, type: stringDictionary });
    return `{
      let request = ${first}; let name = ${second};
      let headers = ${headers};
      let header = headers.borrow().get("cookie").cloned();
      ${cookiePairs}
      pairs.filter(|(key, _)| *key == name.as_ref()).last().map(|(_, value)| std::rc::Rc::<str>::from(value))
    }`;
  }
  if (operation === "cookie.set") {
    return emitHttpResponse("http.setHeader",
      [first, stringLiteral("set-cookie"), serializeCookie(second, third, fourth, types[3])], [types[0], "string", "string"]);
  }
  return serializeCookie(first, second, third, types[2]);
}

function serializeCookie(first, second, third, optionsType) {
  return `{
    let name = ${first}; let value = ${second}; let options = ${third};
    let valid_name = ${validName};
    let valid_field = |field: &str| !field.chars().any(|ch| ch.is_control() || ch == ';');
    if !valid_name(&name) { ${emitThrow('"cookie.serialize: invalid cookie name"')} }
    if !valid_field(&value) { ${emitThrow('"cookie.serialize: invalid cookie value"')} }
    let mut output = format!("{name}={value}");
    ${emitCookieOptions(optionsType)}
    std::rc::Rc::<str>::from(output)
  }`;
}
