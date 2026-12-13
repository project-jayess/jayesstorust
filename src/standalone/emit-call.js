import { join, mutable, push } from "jayess:array";
import { quote } from "./rust-text.js";
import { captureLocals, captureValues } from "./emit-captures.js";

export function namedCallable(target) {
  return join(["V::named(", target.target, ", ", quote(target.target), ", ", quote(target.name), ", ",
    target.minimum, ", ", target.maximum, ")"], "");
}

export function closureCallable(arity, bindings, body) {
  return join(["V::closure(", captureValues(bindings), ", ", arity.minimum, ", ", arity.maximum,
    ", |captures, args| {\n", captureLocals(bindings), body, "\n})"], "");
}

export function callArguments(entries, hasSpread) {
  const pieces = mutable([hasSpread ? "{ let mut arguments = Vec::new();\n" : "vec!["]);
  for (const entry of entries) {
    if (!hasSpread) { push(pieces, join([entry.code, ", "], "")); }
    else if (entry.spread) {
      push(pieces, join(["runtime::spread_array(&mut arguments, ", entry.code, ");\n"], ""));
    } else { push(pieces, join(["arguments.push(", entry.code, ");\n"], "")); }
  }
  push(pieces, hasSpread ? "arguments }" : "]");
  return join(pieces, "");
}

export function valueCall(callee, args, optional) {
  if (optional) {
    return join(["{ let callee = ", callee, "; if matches!(callee, V::Null) { V::Null } else { ",
      "runtime::invoke(callee, ", args, ") } }"], "");
  }
  return join(["runtime::invoke(", callee, ", ", args, ")"], "");
}
