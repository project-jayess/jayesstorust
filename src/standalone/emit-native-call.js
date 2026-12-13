import { join, mutable, pop, push } from "jayess:array";

export function emitNativeCall(target, dependency, symbol, arity) {
  const parts = mutable([""]);
  pop(parts);
  var position = 0;
  while (position < arity) {
    push(parts, join(["runtime::number(&runtime::arg(&args, ", position, "))"], ""));
    position = position + 1;
  }
  return join(["fn ", target, "(args: Vec<V>) -> V {\n    V::Number(::", dependency, "::r#", symbol,
    "(", join(parts, ", "), "))\n}\n"], "");
}
