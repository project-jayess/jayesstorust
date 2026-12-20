import { mutable, push, pop, get, length, join } from "jayess:array";
import { fail } from "./cursor.js";
import { rustLocal } from "./rust-text.js";
import { findMember } from "./module-members.js";
import { transferStack } from "./transfer-scope.js";
import { captureBinding, captureStack } from "./capture-scope.js";
import { controlBoundaries } from "./control-boundary.js";
import { functionEffects } from "./worker-effects.js";
import { shapeIds } from "./shape-plan.js";

export function scope(syntax, members, textAliases, analysis) {
  const locals = mutable([{ name: "", target: "", mutable: false, depth: 0, valueKind: "", fixedCount: -1, classId: "", shape: -1 }]);
  pop(locals);
  const privateNames = mutable([""]);
  pop(privateNames);
  return { syntax, members, locals, depth: 0, targets: transferStack(), captures: captureStack(),
    boundaries: controlBoundaries(), next: 0, nextTarget: 0, asynchronous: false, generating: false, returnMode: "", suspensions: 0,
    expressionEffects: 0,
    classOwner: "", classBase: "", receiverReady: false, fieldReceiver: false, privateNames, textAliases,
    native: analysis.native, workers: analysis.workers, layouts: analysis.layouts, effects: functionEffects(), shapes: analysis.shapes,
    shapeFunction: "", returnShapes: shapeIds(), returnDepth: -1, directExit: false, bodyChecks: false, bodyBlock: -1 };
}

export function temporary(state) {
  const target = rustLocal(state.next);
  state.next = state.next + 1;
  return target;
}

export function declare(state, name, writable, valueKind = "", fixedCount = -1, classId = "", shape = -1) {
  for (const entry of state.locals) {
    if (entry.depth === state.depth && entry.name === name) {
      fail(state.syntax, join(["Duplicate binding '", name, "'"], ""));
    }
  }
  const target = temporary(state);
  push(state.locals, { name, target, mutable: writable, depth: state.depth,
    valueKind: writable ? "" : valueKind, fixedCount: writable ? -1 : fixedCount, classId: writable ? "" : classId, shape });
  return target;
}

export function local(state, name) {
  var index = length(state.locals);
  while (index > 0) {
    index = index - 1;
    const found = get(state.locals, index);
    if (found !== null && found.name === name) {
      captureBinding(state, found, index);
      return found;
    }
  }
  return { name: "", target: "", mutable: false, depth: 0, valueKind: "", fixedCount: -1, classId: "", shape: -1 };
}

export function moduleBinding(state, name) {
  const member = findMember(state.members, name);
  if (member.kind === "ambiguous") {
    fail(state.syntax, join(["Ambiguous export '", name, "'"], ""));
  }
  return member;
}

export function isNamespace(state, name) {
  return local(state, name).target === "" && moduleBinding(state, name).kind === "namespace";
}

export function leaveScope(state, count) {
  while (length(state.locals) > count) { pop(state.locals); }
  state.depth = state.depth - 1;
}
