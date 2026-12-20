import { saveCallTarget } from "./generator-call-operands.js";
import { saveLiteralEntries } from "./generator-literal-operands.js";

export function saveMarkupFrames(frame, component, save) {
  for (let current = frame; current; current = current.parent) {
    saveMarkupOperands(current.parts, component, save);
    component = current.component;
  }
}

function saveMarkupOperands(parts, component, save) {
  if (component) {
    saveLiteralEntries(component.args[0].fields, true, save);
    component.savedCallee ??= saveCallTarget(component.callee, save);
  }
  // The operand planner reverses this list to restore source evaluation order.
  for (let index = parts.length - 1; index >= 0; index--) {
    const part = parts[index];
    if (typeof part !== "string" && part.context !== "generatedSceneId") part.expression = save(part.expression);
  }
}
