import { emitThrow } from "./emit-exceptions.js";
import { emitClampedIndex } from "./emit-clamped-index.js";
import { padText, repeatText } from "./string-sizing-runtime.js";

export function emitSizedString(operation, size, fill) {
  const oversized = emitThrow('"string: result is too large"');
  if (operation === "repeat") return `${repeatText}${emitClampedIndex("count", size, "string")}
    jayess_repeat_text(&text, count).unwrap_or_else(|| { ${oversized} })`;

  return `${padText}let size_arg = ${size};
    let fill: std::rc::Rc<str> = ${fill ?? 'std::rc::Rc::from(" ")'};
    ${emitClampedIndex("size", "size_arg", "string")}
    jayess_pad_text(&text, size, &fill, ${operation === "padStart"}).unwrap_or_else(|| { ${oversized} })`;
}
