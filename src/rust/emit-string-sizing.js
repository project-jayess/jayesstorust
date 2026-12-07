import { emitThrow } from "./emit-exceptions.js";
import { emitClampedIndex } from "./emit-clamped-index.js";

export function emitSizedString(operation, size, fill) {
  const oversized = emitThrow('"string: result is too large"');
  if (operation === "repeat") return `${emitClampedIndex("count", size, "string")}
    let capacity = text.len().checked_mul(count).unwrap_or_else(|| { ${oversized} });
    let mut output = String::new();
    output.try_reserve_exact(capacity).unwrap_or_else(|_| { ${oversized} });
    if !text.is_empty() {
      for _ in 0..count { output.push_str(&text); }
    }
    std::rc::Rc::<str>::from(output)`;

  return `let size_arg = ${size};
    let fill: std::rc::Rc<str> = ${fill ?? 'std::rc::Rc::from(" ")'};
    ${emitClampedIndex("size", "size_arg", "string")}
    let missing = size.saturating_sub(text.chars().count());
    let width = fill.chars().count();
    if missing == 0 || width == 0 { text } else {
      let partial = fill.chars().take(missing % width).map(char::len_utf8).sum::<usize>();
      let capacity = (missing / width).checked_mul(fill.len())
        .and_then(|bytes| bytes.checked_add(partial))
        .and_then(|bytes| bytes.checked_add(text.len())).unwrap_or_else(|| { ${oversized} });
      let mut output = String::new();
      output.try_reserve_exact(capacity).unwrap_or_else(|_| { ${oversized} });
      ${operation === "padEnd" ? "output.push_str(&text);" : ""}
      output.extend(fill.chars().cycle().take(missing));
      ${operation === "padStart" ? "output.push_str(&text);" : ""}
      std::rc::Rc::<str>::from(output)
    }`;
}
