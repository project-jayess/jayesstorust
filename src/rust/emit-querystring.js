import { percentDecoder, percentEncoder } from "./emit-percent-codec.js";
import { emitObjectIntrinsic } from "./emit-object-intrinsic.js";
import { emitStringPairs } from "./emit-string-pairs.js";

function parse(input) {
  return `{
    let input = ${input};
    let decode = ${percentDecoder("querystring.parse", true)};
    let mut values = std::collections::BTreeMap::new();
    for part in input.strip_prefix('?').unwrap_or(&input).split('&').filter(|part| !part.is_empty()) {
      let (key, value) = part.split_once('=').unwrap_or((part, ""));
      values.insert(decode(key), decode(value));
    }
    std::rc::Rc::new(std::cell::RefCell::new(values))
  }`;
}

function stringify(input, type) {
  return `{
    let input = ${input};
    ${emitStringPairs(type)}
    let encode = ${percentEncoder(true)};
    let mut output = String::new();
    for (key, value) in pairs.iter() {
      if !output.is_empty() { output.push('&'); }
      encode(key, &mut output);
      output.push('=');
      encode(value, &mut output);
    }
    std::rc::Rc::<str>::from(output)
  }`;
}

export function emitQuerystring(operation, args, types, result) {
  const [input, key, value] = args;
  switch (operation) {
    case "querystring.parse": return parse(input);
    case "querystring.stringify": return stringify(input, types[0]);
    case "querystring.set":
      return `{ let input = ${input}; let key = ${key}; let value = ${value};
        input.borrow_mut().insert(key, value); input }`;
    case "querystring.get":
    case "querystring.has":
      return emitObjectIntrinsic(operation.replace("querystring.", "object."), args, types, result);
    default: throw new TypeError(`Unsupported query string intrinsic: ${operation}`);
  }
}
