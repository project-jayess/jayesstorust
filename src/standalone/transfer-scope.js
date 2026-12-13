import { get, join, length, mutable, pop, push } from "jayess:array";
import { fail } from "./cursor.js";
import { protectedDepth } from "./control-boundary.js";
import { hasLabel, noLabels } from "./statement-labels.js";

export function transferStack() {
  const stack = mutable([{ id: 0, label: "", epilogue: "", iteration: false, implicit: false, names: noLabels }]);
  pop(stack);
  return stack;
}

function startTarget(state, iteration, hasEpilogue, implicit, names) {
  const id = state.nextTarget;
  state.nextTarget = id + 1;
  const label = join(["'jayess_target_", id], "");
  const epilogue = hasEpilogue ? join(["'jayess_epilogue_", id], "") : "";
  const target = { id, label, epilogue, iteration, implicit, names };
  push(state.targets, target);
  return target;
}

export function startLoop(state, hasEpilogue, names) {
  return startTarget(state, true, hasEpilogue, true, names);
}

export function startSwitch(state, names) {
  return startTarget(state, false, false, true, names);
}

export function startLabeled(state, names) {
  return startTarget(state, false, false, false, names);
}

export function endTarget(state) {
  pop(state.targets);
}

export function transfer(state, action, label) {
  var position = length(state.targets);
  while (position > 0) {
    position = position - 1;
    const target = get(state.targets, position);
    if (target !== null) {
      const accepts = action === "break" || target.iteration;
      if (label === "" && target.implicit && accepts) { return targetTransfer(state, target, position, action); }
      if (label !== "" && hasLabel(target.names, label)) {
        if (!accepts) { fail(state.syntax, join(["Continue label '", label, "' must target a loop"], "")); }
        return targetTransfer(state, target, position, action);
      }
    }
  }
  if (label !== "") { fail(state.syntax, join(["Unknown control label '", label, "'"], "")); }
  fail(state.syntax, action === "break" ? "Loop control requires an enclosing loop or switch"
    : "Loop control requires an enclosing loop");
  return "";
}

export function targetTransfer(state, target, position, action) {
  if (position < protectedDepth(state)) {
    const variant = action === "break" ? "Break" : "Continue";
    return join(["return runtime::Flow::", variant, "(", target.id, ");\n"], "");
  }
  if (action === "continue" && target.epilogue !== "") {
    return join(["break ", target.epilogue, ";\n"], "");
  }
  return join([action, " ", target.label, ";\n"], "");
}

export function loopStatement(target, before, body, after) {
  return join([target.label, ": loop {\n", before, target.epilogue, ": ", body, after, "}\n"], "");
}

export function exitUnless(target, condition) {
  return join(["if !", condition, " { break ", target.label, "; }\n"], "");
}
