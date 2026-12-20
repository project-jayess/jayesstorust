import { nullable } from "../semantic/value-types.js";
import { emitCookieOptions } from "./emit-cookie-options.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue } from "./emit-union.js";
import { emitHttpResponse } from "./emit-http-response.js";
import { readField } from "./emit-object.js";
import { stringDictionary } from "../stdlib/string-dictionary.js";
import { stringLiteral } from "./value-types.js";
import { cookieFormatting, cookieName, cookieParsing } from "./cookie-runtime.js";

export function emitCookie(operation, [first, second, third, fourth], types) {
  if (operation === "cookie.parse") {
    const header = convertValue(first, types[0], nullable("string"));
    return `{
      ${cookieName}
      ${cookieParsing}
      let header: Option<std::rc::Rc<str>> = ${header};
      let cookies = cookie_pairs(header.as_deref().unwrap_or(""))
        .map(|(name, value)| (std::rc::Rc::<str>::from(name), std::rc::Rc::<str>::from(value)))
        .collect::<std::collections::BTreeMap<_, _>>();
      std::rc::Rc::new(std::cell::RefCell::new(cookies))
    }`;
  }
  if (operation === "cookie.get") {
    const headers = readField("request", { index: 2, type: stringDictionary });
    return `{
      ${cookieName}
      ${cookieParsing}
      let request = ${first}; let name = ${second};
      let headers = ${headers};
      let header = headers.borrow().get("cookie").cloned();
      cookie_pairs(header.as_deref().unwrap_or(""))
        .filter(|(key, _)| *key == name.as_ref()).last().map(|(_, value)| std::rc::Rc::<str>::from(value))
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
    ${cookieName}
    ${cookieFormatting}
    let name = ${first}; let value = ${second}; let options = ${third};
    let options = ${emitCookieOptions(optionsType)};
    let output = format_cookie(&name, &value, &options).unwrap_or_else(|error| {
      ${emitThrow('format!("cookie.serialize: {}", error)')}
    });
    std::rc::Rc::<str>::from(output)
  }`;
}
