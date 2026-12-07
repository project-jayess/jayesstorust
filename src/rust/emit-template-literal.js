import { scalarString } from "./emit-scalar-string.js";
import { quotedString, stringLiteral } from "./value-types.js";

export function emitTemplateLiteral(parts, emit) {
  if (parts.length === 1) return stringLiteral(parts[0]);
  const statements = parts.map((part) => {
    if (typeof part === "string") return part ? `text.push_str(${quotedString(part)});` : "";
    const value = emit(part, false);
    const text = part.type === "string" ? value : scalarString(value, part.type);
    return `text.push_str(&(${text}));`;
  });
  return `{ let mut text = String::new(); ${statements.join(" ")} std::rc::Rc::<str>::from(text) }`;
}
