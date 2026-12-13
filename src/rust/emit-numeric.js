export function emitNumeric(operation, args) {
  const [value, other] = args;
  switch (operation) {
    case "math.abs":
    case "math.floor":
    case "math.ceil":
    case "math.round":
    case "math.sin":
    case "math.cos":
      return `f64::${operation.split(".")[1]}(${value})`;
    case "math.min":
    case "math.max":
      return `IntoIterator::into_iter([${args.join(", ")}]).reduce(f64::${operation.split(".")[1]}).unwrap()`;
    case "math.sqrt":
      return `{ let value = ${value}; if value < 0.0 { None } else { Some(value.sqrt()) } }`;
    case "math.pow":
      return `f64::powf(${value}, ${other})`;
    case "math.atan2":
      return `f64::atan2(${value}, ${other})`;
    case "number.parseInt":
    case "number.parseFloat":
      return parseNumber(value, operation === "number.parseInt");
    default:
      throw new TypeError(`Unsupported numeric intrinsic: ${operation}`);
  }
}

function parseNumber(code, integer) {
  const guard = integer
    ? `let digits = text.strip_prefix(['+', '-']).unwrap_or(text);
       if digits.is_empty() || !digits.bytes().all(|byte| byte.is_ascii_digit()) { None } else`
    : "";
  return `{ let input = ${code};
    let text = input.trim_matches(|ch: char| ch.is_ascii_whitespace() || ch == '\\u{000b}');
    ${guard} { text.parse::<f64>().ok().filter(|number| number.is_finite()) }
  }`;
}
