import { startsWith } from "jayess:string";
import { length, mutable, pop, push } from "jayess:array";
import { failAt } from "./diagnostic.js";

export function functionEffects() {
  const calls = mutable([""]);
  pop(calls);
  return { calls, moduleState: false, native: false };
}

export function workerPlan() {
  const functions = mutable([{ target: "", asynchronous: false, generating: false, effects: functionEffects() }]);
  const uses = mutable([{ target: "", background: false, filename: "", line: 0, column: 0 }]);
  pop(functions);
  pop(uses);
  return { functions, uses };
}

export function observeWorkerEffect(effects, member) {
  if (member.kind === "global" || member.kind === "class") { effects.moduleState = true; }
  if (startsWith(member.target, "jayess_native_call_")) { effects.native = true; }
  if (startsWith(member.target, "jayess_fn_")) { push(effects.calls, member.target); }
}

function checkWorker(plan, use) {
  const visited = mutable([""]);
  const pending = mutable([use.target]);
  pop(visited);
  while (length(pending) > 0) {
    const target = pop(pending) ?? "";
    var seen = false;
    for (const name of visited) { if (name === target) { seen = true; } }
    if (seen) { continue; }
    push(visited, target);
    for (const entry of plan.functions) {
      if (entry.target !== target) { continue; }
      if (target === use.target && entry.generating) {
        failAt(use.filename, use.line, use.column, "Worker entry must return transferable data or a task");
      }
      if (target === use.target && entry.asynchronous && !use.background) {
        failAt(use.filename, use.line, use.column, "thread.spawn requires a synchronous worker");
      }
      const effects = entry.effects;
      if (effects.moduleState || effects.native) {
        failAt(use.filename, use.line, use.column, "Worker functions cannot access module state or call native dependencies");
      }
      for (const callee of effects.calls) { push(pending, callee); }
      break;
    }
  }
}

export function validateWorkers(plan) {
  for (const use of plan.uses) { checkWorker(plan, use); }
}
