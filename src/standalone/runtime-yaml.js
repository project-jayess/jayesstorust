import { join } from "jayess:array";
import { yamlRuntime } from "../rust/yaml-runtime.js";

export function runtimeYaml() {
  return join([yamlRuntime("super"), `
pub fn yaml_parse(args: Vec<V>) -> V {
    let parsed = jayess_yaml::parse(text(&args[0])).unwrap_or_else(|(line, message)| {
        fault(&format!("yaml.parse: {message} on line {line}"))
    });
    V::Json(parsed)
}

pub fn yaml_stringify(args: Vec<V>) -> V {
    let value = json_data(&args[0], "yaml.stringify: expected JSON-compatible fields");
    V::text(jayess_yaml::format(&value).unwrap_or_else(|error| fault(&format!("yaml.stringify: {error}"))))
}
`], "");
}
