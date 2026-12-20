import { get, join, length, mutable, push } from "jayess:array";
import { cursor, expect } from "./cursor.js";
import { expression } from "./expression.js";
import { rustGlobal, rustInitializer } from "./rust-text.js";
import { scope } from "./symbols.js";
import { blockReader } from "./statement.js";
import { classBase, rustClass } from "./link-classes.js";
import { emitClassKeys } from "./emit-class-keys.js";
import { textAliases } from "./text-choices.js";
import { classLayout } from "./class-layout.js";
import { expressionShape, shapeBinding, storedExpressionShape } from "./shape-plan.js";

export function emitModuleState(module, members, id, analysis) {
  const declarations = mutable(["std::thread_local! {\n"]);
  const writes = mutable([join(["fn ", rustInitializer(id), "() {\n"], "")]);
  var globalIndex = 0;
  var classIndex = 0;
  const aliases = textAliases();
  for (const initializer of module.initializers) {
    if (initializer === "class") {
      const declaration = get(module.classes, classIndex);
      if (declaration === null) { throw "Missing class initializer"; }
      const target = rustClass(id, classIndex);
      const layout = classLayout(target, classBase(module, members, declaration).target);
      const keys = emitClassKeys(module, members, declaration, aliases, analysis, layout);
      push(analysis.layouts, layout);
      push(writes, join([target, "_init(", keys, ");\n"], ""));
      classIndex = classIndex + 1;
      continue;
    }
    const global = get(module.globals, globalIndex);
    if (global === null) { throw "Missing module initializer"; }
    const target = rustGlobal(id, globalIndex);
    const state = scope(cursor(module.tokens, module.filename, global.initializer, module.path), members, aliases, analysis);
    const initial = expression(state, 0, blockReader(state));
    expect(state.syntax, ";");
    if (!global.writable) {
      shapeBinding(analysis.shapes, target, storedExpressionShape(analysis.shapes, expressionShape(analysis.shapes, initial)), "");
    }
    if (!global.writable && length(initial.choices) > 0) {
      push(aliases, { target, choices: initial.choices });
    }
    push(declarations, join(["static ", target, ": std::cell::RefCell<Option<V>> = const { std::cell::RefCell::new(None) };\n"], ""));
    push(writes, join(["runtime::init_global(&", target, ", ", initial.code, ");\n"], ""));
    globalIndex = globalIndex + 1;
  }
  push(declarations, "}\n");
  push(writes, "}\n");
  return join([join(declarations, ""), join(writes, "")], "");
}
