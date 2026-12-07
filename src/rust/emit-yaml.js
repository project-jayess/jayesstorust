import { emitThrow } from "./emit-exceptions.js";
import { emitJson } from "./emit-json.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { yamlParse } from "./yaml-parse.js";

function formatYaml(value) {
  return `{
    use crate::JayessJson as Json;
    fn field(output: &mut String, key: &str, value: &crate::JsonValue, indent: &str) {
      if key.is_empty() { ${emitThrow('"yaml.stringify: empty mapping key"')} }
      output.push_str(indent);
      let key = ${emitJson("std::rc::Rc::<str>::from(key)", "string")};
      output.push_str(&key);
      output.push(':');
      if let Json::Object(fields) = value.as_ref() {
        if !indent.is_empty() { ${emitThrow('"yaml.stringify: nested sections are unsupported"')} }
        output.push('\\n');
        for (key, value) in fields { field(output, key, value, "  "); }
      } else {
        if matches!(value.as_ref(), Json::Array(items) if items.iter().any(|item|
          matches!(item.as_ref(), Json::Array(_) | Json::Object(_)))) {
          ${emitThrow('"yaml.stringify: inline arrays require scalar items"')}
        }
        let text = ${emitJson("value.clone()", "jsonValue")};
        output.push(' ');
        output.push_str(&text);
        output.push('\\n');
      }
    }
    let value = ${value};
    let Json::Object(fields) = value.as_ref() else {
      ${emitThrow('"yaml.stringify: expected a configuration object"')}
    };
    let mut output = String::new();
    for (key, value) in fields { field(&mut output, key, value, ""); }
    std::rc::Rc::<str>::from(output)
  }`;
}

export function emitYaml(operation, [input], [type]) {
  if (operation === "yaml.stringify") {
    return formatYaml(type === "jsonValue" ? input : emitJsonAccess("json.parse", [emitJson(input, type)]));
  }
  return `{
    let text = ${input};
    ${yamlParse}
    parse(&text).unwrap_or_else(|(line, message)| {
      ${emitThrow('format!("yaml.parse: {} on line {}", message, line)')}
    })
  }`;
}
