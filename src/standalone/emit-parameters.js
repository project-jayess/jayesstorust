import { join, mutable, push } from "jayess:array";
import { at, fail } from "./cursor.js";
import { patternBindings } from "./binding-pattern.js";
import { binary } from "./rust-expression.js";
import { declare } from "./symbols.js";
import { initializeLocal } from "./emit-local.js";
import { requireKnownKind } from "./value-kind.js";
import { expressionShape, parameterShape, shapeIds } from "./shape-plan.js";

export function bindParameters(state, parameters, read) {
  const syntax = state.syntax;
  const end = syntax.index;
  const parts = mutable([""]);
  var index = 0;
  for (const parameter of parameters) {
    const examples = shapeIds();
    var argument = parameter.rest ? join(["V::array(args[args.len().min(", index, ")..].to_vec())"], "")
      : join(["runtime::arg(&args, ", index, ")"], "");
    if (parameter.fallback >= 0) {
      syntax.index = parameter.fallback;
      const fallback = read();
      if (!at(syntax, ",") && !at(syntax, ")")) { fail(syntax, "Expected the end of the default expression"); }
      requireKnownKind(syntax, fallback.valueKind, parameter.pattern.kind, "Destructured parameter default");
      argument = binary("??", argument, fallback.code);
      push(examples, expressionShape(state.shapes, fallback));
    }
    if (parameter.pattern.start >= 0) {
      push(parts, patternBindings(state, parameter.pattern.start, argument, true, read));
    } else {
      const shape = state.shapeFunction === "" || parameter.rest ? -1
        : parameterShape(state.shapes, state.shapeFunction, index, examples);
      const local = declare(state, parameter.identifier, true, "", -1, "", shape);
      push(parts, initializeLocal(local, argument, true));
    }
    index = index + 1;
  }
  syntax.index = end;
  return join(parts, "");
}
