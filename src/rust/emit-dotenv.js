import { emitThrow } from "./emit-exceptions.js";
import { emitStringPairs } from "./emit-string-pairs.js";

export function emitDotenv(operation, input, type) {
  if (operation === "dotenv.parse") {
    const malformed = emitThrow('format!("dotenv.parse: invalid assignment on line {}", index + 1)');
    return `{
      let input = ${input};
      let mut values = std::collections::BTreeMap::new();
      for (index, line) in input.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') { continue; }
        let Some((key, value)) = line.split_once('=') else { ${malformed} };
        let key = key.trim();
        if key.is_empty() { ${malformed} }
        values.insert(std::rc::Rc::<str>::from(key), std::rc::Rc::<str>::from(value.trim()));
      }
      std::rc::Rc::new(std::cell::RefCell::new(values))
    }`;
  }
  return `{
    let input = ${input};
    ${emitStringPairs(type)}
    let mut text = String::new();
    for (key, value) in pairs.iter() {
      if key.is_empty() || key.starts_with('#') || key.trim() != key.as_ref()
        || key.contains(['=', '\\r', '\\n']) || value.trim() != value.as_ref() || value.contains(['\\r', '\\n']) {
        ${emitThrow('"dotenv.stringify: key or value cannot be represented"')}
      }
      if !text.is_empty() { text.push('\\n'); }
      text.push_str(key);
      text.push('=');
      text.push_str(value);
    }
    std::rc::Rc::<str>::from(text)
  }`;
}
