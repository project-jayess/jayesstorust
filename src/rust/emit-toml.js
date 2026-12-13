import { emitThrow } from "./emit-exceptions.js";
import { emitJson } from "./emit-json.js";
import { fromToml, toToml } from "./toml-values.js";

export function emitToml(operation, [input], [type]) {
  const complete = (code) => `${code}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  if (operation === "toml.parse") return `{
    use crate::{JayessJson, JsonValue};
    ${fromToml}
    let text = ${input};
    let value = ${complete("jayess_toml::from_str::<jayess_toml::Value>(&text)")};
    ${complete("from_toml(value)")}
  }`;
  const value = type === "jsonValue" ? input : `{
    let text = ${emitJson(input, type)};
    std::rc::Rc::new(${complete('crate::_jayess_read_json(&text, true).map_err(|(message, _)| message)')})
  }`;
  return `{
    use crate::JayessJson;
    ${toToml}
    let value = ${value};
    if !matches!(value.as_ref(), crate::JayessJson::Object(_)) {
      ${emitThrow('"toml.stringify: expected a configuration object"')}
    }
    let table = ${complete("to_toml(&value)")};
    std::rc::Rc::<str>::from(${complete("jayess_toml::to_string(&table)")})
  }`;
}
