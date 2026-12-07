import { emitThrow } from "./emit-exceptions.js";

export function emitRustCharArgument(value) {
  return `{
    let text = ${value};
    let mut chars = text.chars();
    match (chars.next(), chars.next()) {
      (Some(character), None) => character,
      _ => { ${emitThrow('"Rust char argument requires exactly one Unicode scalar value"')} },
    }
  }`;
}
