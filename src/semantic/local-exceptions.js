import { joinTypes } from "./value-types.js";
import { isCompletionExample } from "./completion-values.js";
import { nonStringRejection } from "./task-rejections.js";

export function checkThrow(statement, type, target, escaping, fail) {
  if (type === "string") return;
  if (!target && escaping) {
    statement.escapingThrow = true;
    addThrow(escaping, nonStringRejection(type));
    return;
  }
  if (!target) fail(statement.value, "Non-string throw expressions require an enclosing catch in the same function");
  if (target.generator && !isCompletionExample(type)) {
    fail(statement.value, "Thrown values in generator catches require cycle-safe storage");
  }
  statement.localThrow = target;
  target.type = joinTypes([target.type, type]);
}

export function prepareLocalCatch(statement) {
  const binding = statement.handler?.[0]?.value;
  if (binding?.kind === "caughtMessage") binding.type = statement.localCatch.type;
}

export function checkThrowEffect(type, node, target, escaping, fail) {
  if (type === undefined) return;
  if (!target && escaping) {
    addThrow(escaping, type);
    return;
  }
  if (!target) fail(node, "Non-string throws require a local catch in this context");
  if (target.generator && !isCompletionExample(type)) {
    fail(node, "Thrown values in generator catches require cycle-safe storage");
  }
  target.type = joinTypes([target.type, type]);
  addThrow(target, type);
}

export function joinThrows(...types) {
  const effects = types.filter((type) => type !== undefined);
  return effects.length ? joinTypes(effects) : undefined;
}

export function addThrow(evidence, type) {
  if (type !== undefined) evidence.throws = joinThrows(evidence.throws, type);
}
