import { join } from "jayess:array";
import { fromToml, toToml } from "../rust/toml-values.js";

export function runtime_toml(alias) {
  const importAlias = alias === "jayess_toml" ? "" : join(["use ::", alias, " as jayess_toml;\n"], "");
  return join([importAlias, fromToml, toToml, `
fn toml_result<T, E: std::fmt::Display>(operation: &str, result: Result<T, E>) -> T {
    result.unwrap_or_else(|error| fault(&format!("toml.{operation}: {error}")))
}

pub fn toml_parse(args: Vec<V>) -> V {
    let value = toml_result("parse", jayess_toml::from_str::<jayess_toml::Value>(text(&args[0])));
    V::Json(toml_result("parse", from_toml(value)))
}

pub fn toml_stringify(args: Vec<V>) -> V {
    let value = json_data(&args[0], "toml.stringify: expected JSON-compatible fields");
    if !matches!(value.as_ref(), JayessJson::Object(_)) { fault("toml.stringify: expected a configuration object"); }
    let table = toml_result("stringify", to_toml(&value));
    V::text(toml_result("stringify", jayess_toml::to_string(&table)))
}
`], "");
}
