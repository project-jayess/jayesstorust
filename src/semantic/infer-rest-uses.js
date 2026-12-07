import { patternKeyChoices } from "../ast/pattern-key-choices.js";
import { walkParameterBody } from "./walk-parameter-body.js";

const numericOperators = new Set(["+", "-", "*", "/", "%", "<", "<=", ">", ">="]);

export function inferRestUses(parameters, body) {
  const candidates = new Set();
  function collect(pattern) {
    for (const { member, target } of pattern.entries ?? []) {
      if (member.restFrom !== undefined) candidates.add(target.name);
      else collect(target);
    }
  }
  for (const { pattern, rest } of parameters) {
    if (rest && pattern.kind === "identifier") candidates.add(pattern.name);
    else collect(pattern);
  }
  const uses = new Map();
  const reassigned = new Set();
  if (candidates.size) walkParameterBody(body, (node, shadowed, parent) => {
    if (node.kind === "assignment" && node.target.kind === "identifier" && !shadowed.has(node.target.name)) {
      reassigned.add(node.target.name);
    }
    if (node.kind !== "member" || node.object.kind !== "identifier" ||
        shadowed.has(node.object.name) || !candidates.has(node.object.name)) return;
    const keys = patternKeyChoices(node.member);
    if (!keys) return;
    if (!uses.has(node.object.name)) uses.set(node.object.name, new Set());
    for (const key of keys) {
      if (typeof key === "string" ||
          (parent?.kind === "binary" && numericOperators.has(parent.operator)) ||
          (parent?.kind === "unary" && parent.operator !== "!")) uses.get(node.object.name).add(key);
    }
  });
  for (const name of reassigned) uses.delete(name);
  return uses;
}

export function addRestFields(pattern, fields, uses, fail) {
  const rest = pattern.entries.at(-1);
  if (!rest || rest.member.restFrom === undefined) return;
  const offset = rest.member.restFrom;
  if (pattern.kind === "arrayPattern") {
    const length = inferredRestLength(rest.target, uses, fail, offset);
    for (let index = offset; index < offset + length; index++) fields.set(index, "number");
    return;
  }
  for (const key of uses.get(rest.target.name) ?? []) {
    if (pattern.kind === "objectPattern" && typeof key === "string") {
      if (!fields.has(key)) fields.set(key, "number");
    }
  }
}

export function inferredRestLength(target, uses, fail, offset = 0) {
  let size = 0;
  for (const key of uses.get(target.name) ?? []) {
    if (!Number.isSafeInteger(key) || key < 0) continue;
    if (key + offset >= 4096) fail(target, "Inferred rest index is too large for a fixed callable signature");
    size = Math.max(size, key + 1);
  }
  return size;
}
