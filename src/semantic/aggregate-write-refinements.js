import { canAssign, sameType } from "./value-types.js";

const straightLine = new Set(["assignment", "declaration", "destructure", "expression", "return", "throw", "break", "continue"]);
const loops = new Set(["while", "for", "forEach", "doWhile"]);
const callEffect = 1;
const writeEffect = 2;

// Calls can mutate any aliased aggregate. Gather barriers before semantic
// analysis adds binding references and other metadata to the AST.
export function scanAggregateEffects(body) {
  const calls = new WeakSet();
  const mutations = new WeakSet();
  function visit(node) {
    if (!node || typeof node !== "object") return 0;
    let effect = ["call", "optionalCall", "await"].includes(node.kind) ? callEffect : 0;
    if ((node.kind === "assignment" && node.target.kind !== "identifier") || node.kind === "patternAssignment") {
      effect |= writeEffect;
    }
    for (const child of Object.values(node)) effect |= visit(child);
    if (effect & callEffect) calls.add(node);
    if (effect) mutations.add(node);
    return effect;
  }
  visit(body);
  return { calls, mutations };
}

function slot(node) {
  if (node.kind !== "member" || node.object.kind !== "identifier" || !(node.member.index >= 0)) return undefined;
  return { binding: node.object.binding, index: node.member.index, stored: node.member.type };
}

export function aggregateWriteRefinements(effects, incoming) {
  let facts = new Map(incoming);
  return {
    enter(statement) {
      if (statement.kind === "block" || loops.has(statement.kind)) return;
      if (statement.kind === "if") {
        if (effects.calls.has(statement.condition)) facts.clear();
        return;
      }
      if (!straightLine.has(statement.kind) || effects.calls.has(statement)) facts.clear();
    },
    loopHeader(statement, rebound) {
      if (effects.mutations.has(statement)) facts.clear();
      else for (const binding of rebound) facts.delete(binding);
      return new Map(facts);
    },
    snapshot() {
      return new Map(facts);
    },
    merge(paths) {
      const [first, ...rest] = paths;
      facts = new Map();
      for (const [binding, slots] of first ?? []) {
        const shared = new Map([...slots].filter(([index, type]) => rest.every((path) =>
          sameType(type, path.get(binding)?.get(index)))));
        if (shared.size) facts.set(binding, shared);
      }
    },
    read(node) {
      const field = slot(node);
      return field && facts.get(field.binding)?.get(field.index);
    },
    write(target, actual) {
      if (target.kind === "identifier") {
        facts.delete(target.binding);
        return;
      }
      const field = slot(target);
      // Even a write through a different local can overwrite a tracked slot.
      facts.clear();
      if (field?.binding && canAssign(actual, field.stored) && !sameType(actual, field.stored)) {
        facts.set(field.binding, new Map([[field.index, actual]]));
      }
    },
  };
}
