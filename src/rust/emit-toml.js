import { emitThrow } from "./emit-exceptions.js";
import { emitJson } from "./emit-json.js";

const fromToml = `
  fn from_toml(value: jayess_toml::Value) -> Result<crate::JsonValue, &'static str> {
    use jayess_toml::Value;
    use crate::JayessJson as Json;
    Ok(std::rc::Rc::new(match value {
      Value::String(value) => Json::Text(value.into()),
      Value::Boolean(value) => Json::Boolean(value),
      Value::Integer(value) if value.unsigned_abs() <= 9_007_199_254_740_991 => Json::Number(value as f64),
      Value::Float(value) if value.is_finite() => Json::Number(value),
      Value::Integer(_) | Value::Float(_) => return Err("number is outside the supported range"),
      Value::Datetime(_) => return Err("date and time literals are unsupported"),
      Value::Array(values) => Json::Array(values.into_iter().map(from_toml).collect::<Result<_, _>>()?),
      Value::Table(values) => Json::Object(values.into_iter()
        .map(|(key, value)| Ok((key, from_toml(value)?))).collect::<Result<_, _>>()?),
    }))
  }
`;

const toToml = `
  fn to_toml(value: &crate::JayessJson) -> Result<jayess_toml::Value, &'static str> {
    use jayess_toml::Value;
    use crate::JayessJson::*;
    Ok(match value {
      Text(value) => Value::String(value.to_string()),
      Boolean(value) => Value::Boolean(*value),
      Number(value) if value.fract() == 0.0 && value.abs() <= 9_007_199_254_740_991.0 => Value::Integer(*value as i64),
      Number(value) if value.is_finite() => Value::Float(*value),
      Number(_) => return Err("non-finite numbers are unsupported"),
      Null => return Err("null has no TOML representation"),
      Array(values) => Value::Array(values.iter().map(|value| to_toml(value)).collect::<Result<_, _>>()?),
      Object(values) => Value::Table(values.iter()
        .map(|(key, value)| Ok((key.clone(), to_toml(value)?))).collect::<Result<_, _>>()?),
    })
  }
`;

export function emitToml(operation, [input], [type]) {
  const complete = (code) => `${code}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  if (operation === "toml.parse") return `{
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
    ${toToml}
    let value = ${value};
    if !matches!(value.as_ref(), crate::JayessJson::Object(_)) {
      ${emitThrow('"toml.stringify: expected a configuration object"')}
    }
    let table = ${complete("to_toml(&value)")};
    std::rc::Rc::<str>::from(${complete("jayess_toml::to_string(&table)")})
  }`;
}
