import { emitThrow } from "./emit-exceptions.js";
import { emitJson } from "./emit-json.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { yamlRuntime } from "./yaml-runtime.js";

export function emitYaml(operation, [input], [type]) {
  const parsing = operation === "yaml.parse";
  const value = parsing || type === "jsonValue" ? input : emitJsonAccess("json.parse", [emitJson(input, type)]);
  const call = parsing
    ? `jayess_yaml::parse(&input).unwrap_or_else(|(line, message)| {
      ${emitThrow('format!("yaml.parse: {} on line {}", message, line)')}
    })`
    : `std::rc::Rc::<str>::from(jayess_yaml::format(&input).unwrap_or_else(|message| {
      ${emitThrow('format!("yaml.stringify: {}", message)')}
    }))`;
  return `{
    ${yamlRuntime("crate")}
    let input = ${value};
    ${call}
  }`;
}
