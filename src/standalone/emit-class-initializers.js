import { join, mutable, push } from "jayess:array";
import { expect } from "./cursor.js";
import { classScope } from "./class-scope.js";
import { emitClassKey } from "./emit-class-keys.js";
import { expression } from "./expression.js";
import { block, blockReader } from "./statement.js";
import { inferClassField } from "./class-layout.js";
import { rememberFieldShape } from "./class-field-shapes.js";

export function emitClassInitializers(environment, classSide) {
  const target = environment.target.target;
  const context = classScope(environment, environment.declaration.offset, classSide);
  const state = context.state;
  const receiver = context.receiver;
  state.returnMode = "static";
  state.fieldReceiver = !classSide;
  const head = classSide
    ? join(["fn ", target, "_init(keys: Vec<runtime::ClassKeyInput>) {\nlet ", receiver, " = runtime::begin_class(&",
      target, ", keys);\n"], "")
    : join(["fn ", target, "_fields(", receiver, ": V) {\n"], "");
  const parts = mutable([head]);
  for (const member of environment.declaration.items) {
    if (member.classSide === classSide) {
      state.syntax.index = member.body;
      if (member.kind === "field") {
        const initial = expression(state, 0, blockReader(state));
        expect(state.syntax, ";");
        inferClassField(environment.analysis.layouts, environment.layout, environment.module, member, initial.valueKind);
        const kind = rememberFieldShape(environment.analysis.shapes, environment.module, member, environment.layout, initial);
        push(parts, join(["runtime::init_class_field(&", receiver, ", &", target, ", ", emitClassKey(member),
          ", ", kind, ", ", initial.code, ");\n"], ""));
      } else if (member.kind === "block") {
        push(parts, block(state));
      }
    }
  }
  push(parts, "}\n");
  return join(parts, "");
}
