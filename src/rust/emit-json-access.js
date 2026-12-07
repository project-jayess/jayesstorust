import { emitThrow } from "./emit-exceptions.js";

const scalar = { asString: ["Text", "item.clone()"], asNumber: ["Number", "*item"], asBoolean: ["Boolean", "*item"] };

export function emitJsonAccess(operation, [input, argument]) {
  const name = operation.slice("json.".length);
  if (name === "parse") return `{
    let text = ${input};
    std::rc::Rc::new(crate::_jayess_read_json(&text, true).unwrap_or_else(|(message, offset)| {
      ${emitThrow('format!("json.parse: {} at byte {}", message, offset + 1)')}
    }))
  }`;
  const setup = `let value = ${input}; ${argument === undefined ? "" : `let argument = ${argument};`}`;
  const select = (variant, success, missing = "None") =>
    `match value.as_ref() { crate::JayessJson::${variant}(item) => ${success}, _ => ${missing} }`;
  if (scalar[name]) {
    const [variant, expression] = scalar[name];
    return `{ ${setup} ${select(variant, `Some(${expression})`)} }`;
  }
  switch (name) {
    case "kind": return `{ ${setup} use crate::JayessJson::*;
      std::rc::Rc::<str>::from(match value.as_ref() {
        Null => "null", Boolean(_) => "boolean", Number(_) => "number", Text(_) => "string",
        Array(_) => "array", Object(_) => "object",
      }) }`;
    case "get": return `{ ${setup} ${select("Object", "item.get(argument.as_ref()).cloned()")} }`;
    case "at": return `{ ${setup}
      if argument.fract() == 0.0 && argument >= 0.0 && argument < usize::MAX as f64 {
        ${select("Array", "item.get(argument as usize).cloned()")}
      } else { None }
    }`;
    case "keys": return `{ ${setup}
      std::rc::Rc::new(${select("Object", "item.keys().map(|key| std::rc::Rc::<str>::from(key.as_str())).collect::<Vec<_>>()", "Vec::new()")})
    }`;
    case "items": return `{ ${setup} std::rc::Rc::new(${select("Array", "item.clone()", "Vec::new()")}) }`;
    default: throw new TypeError(`Unsupported JSON accessor: ${operation}`);
  }
}
