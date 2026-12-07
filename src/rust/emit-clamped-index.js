import { emitThrow } from "./emit-exceptions.js";
import { quotedString } from "./value-types.js";

export function emitClampedIndex(name, value, operation) {
  const error = emitThrow(quotedString(`${operation}: expected a finite whole number`));
  return `let ${name}: f64 = ${value};
    if ${name}.fract() != 0.0 { ${error} }
    let ${name} = ${name}.max(0.0) as usize;`;
}
