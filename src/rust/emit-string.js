import { emitSizedString } from "./emit-string-sizing.js";
import { emitClampedIndex } from "./emit-clamped-index.js";

const owned = (value) => `std::rc::Rc::<str>::from(${value})`;

export function emitString(operation, [input, second, third]) {
  return `{ let text = ${input}; ${emitStringBody(operation.slice("string.".length), second, third)} }`;
}

function emitStringBody(operation, second, third) {
  switch (operation) {
    case "trim": return owned("text.trim()");
    case "toLower": return owned("text.to_ascii_lowercase()");
    case "toUpper": return owned("text.to_ascii_uppercase()");
    case "startsWith": return `text.starts_with(&*${second})`;
    case "endsWith": return `text.ends_with(&*${second})`;
    case "includes": return `text.contains(&*${second})`;
    case "indexOf":
      return `text.find(&*${second}).map_or(-1.0, |byte| text[..byte].chars().count() as f64)`;
    case "slice":
      return `let start_arg = ${second};
        ${third === undefined ? "" : `let end_arg = ${third};`}
        ${emitClampedIndex("start", "start_arg", "string")}
        ${third === undefined ? "let end = usize::MAX;" : emitClampedIndex("end", "end_arg", "string")}
        let start_byte = text.char_indices().nth(start).map_or(text.len(), |(byte, _)| byte);
        let end_byte = text[start_byte..].char_indices().nth(end.saturating_sub(start))
          .map_or(text.len(), |(byte, _)| start_byte + byte);
        ${owned("&text[start_byte..end_byte]")}`;
    case "split":
      return `let separator = ${second};
        let parts: Vec<_> = if separator.is_empty() {
          text.split("").filter(|part| !part.is_empty()).map(std::rc::Rc::<str>::from).collect()
        } else {
          text.split(&*separator).map(std::rc::Rc::<str>::from).collect()
        };
        std::rc::Rc::new(parts)`;
    case "replaceFirst":
    case "replaceAll":
      return `let search = ${second}; let replacement = ${third};
        if search.is_empty() { text } else {
          ${owned(operation === "replaceFirst" ? "text.replacen(&*search, &replacement, 1)" : "text.replace(&*search, &replacement)")}
        }`;
    case "padStart":
    case "padEnd":
    case "repeat":
      return emitSizedString(operation, second, third);
    default:
      throw new TypeError(`Unsupported string intrinsic: ${operation}`);
  }
}
