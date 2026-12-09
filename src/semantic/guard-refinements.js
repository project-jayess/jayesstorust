import { isNullableType, sameType } from "./value-types.js";
import { predicateRefinement } from "./type-predicate.js";

function collectTargets(target, names) {
  if (target.kind === "identifier") names.add(target.name);
  for (const entry of target.entries ?? []) collectTargets(entry.target, names);
}

export function scanRefinementWrites(body) {
  const byNode = new WeakMap();
  const closureWrites = new Set();
  const capturedWrites = new WeakMap();
  function visit(node, insideClosure, outerWriters) {
    const names = new Set();
    if (!node || typeof node !== "object") return names;
    const boundary = node.kind === "closure" && !node.generatorStage;
    const writers = boundary ? new Set() : outerWriters;
    if (node.kind === "assignment" || node.kind === "patternAssignment") {
      collectTargets(node.target, names);
      if (insideClosure) for (const name of names) closureWrites.add(name);
    }
    for (const child of Object.values(node)) {
      for (const name of visit(child, insideClosure || node.kind === "closure", writers)) names.add(name);
    }
    if (boundary) {
      capturedWrites.set(node, writers);
      for (const name of names) outerWriters.add(name);
    }
    if (names.size) byNode.set(node, names);
    return names;
  }
  const writers = new Set();
  visit(body, false, writers);
  capturedWrites.set(body, writers);
  return { byNode, closureWrites, capturedWrites };
}

function entry(identifier, refinement, writes) {
  const { binding, name } = identifier;
  if (!binding || binding.staticName) return undefined;
  if (binding.mutable && writes.closureWrites.has(name)) return undefined;
  return { binding, name, refinement };
}

export function nullComparisonRefinement(condition, truth, typeOf) {
  if (condition.kind !== "binary" || !["===", "==", "!==", "!="].includes(condition.operator)) return undefined;
  const node = condition.left.kind === "null" ? condition.right : condition.left;
  const other = node === condition.left ? condition.right : condition.left;
  if (other.kind !== "null" || node.kind !== "identifier" || node.member) return undefined;
  const type = typeOf(node);
  if (!isNullableType(type)) return undefined;
  const equal = condition.operator.startsWith("=");
  return { identifier: node, refinement: truth === equal ? "null" : type.inner };
}

export function refineGuardBranch(condition, truth, writes) {
  const outcomes = guardOutcomes(condition, (test, result) => {
    const predicate = predicateRefinement(test, result);
    if (predicate) return entry(predicate.argument, predicate.type, writes);
    const comparison = nullComparisonRefinement(test, result, (node) => node.type);
    return comparison && entry(comparison.identifier, comparison.refinement, writes);
  });
  return truth ? outcomes.truthy : outcomes.falsy;
}

export function guardOutcomes(condition, findFact) {
  if (condition.kind === "unary" && condition.operator === "!") {
    const { truthy, falsy } = guardOutcomes(condition.operand, findFact);
    return { truthy: falsy, falsy: truthy };
  }
  if (condition.kind === "binary" && ["&&", "||"].includes(condition.operator)) {
    const left = guardOutcomes(condition.left, findFact);
    const right = guardOutcomes(condition.right, findFact);
    if (condition.operator === "&&") {
      return {
        truthy: new Map([...left.truthy, ...right.truthy]),
        falsy: new Map(intersectRefinements([left.falsy, new Map([...left.truthy, ...right.falsy])])),
      };
    }
    return {
      truthy: new Map(intersectRefinements([left.truthy, new Map([...left.falsy, ...right.truthy])])),
      falsy: new Map([...left.falsy, ...right.falsy]),
    };
  }
  const facts = (truth) => {
    const fact = findFact(condition, truth);
    return new Map(fact ? [[fact.binding, fact]] : []);
  };
  return { truthy: facts(true), falsy: facts(false) };
}

export function refineNullAssignment(target, type, writes) {
  if (isNullableType(type) || !isNullableType(target.binding?.type)) return undefined;
  return entry(target, type === "null" ? "null" : target.binding.type.inner, writes);
}

export function intersectRefinements(paths) {
  const [first, ...others] = paths;
  return [...(first ?? [])].filter(([binding, fact]) =>
    others.every((path) => sameType(path.get(binding)?.refinement, fact.refinement)));
}

export function clearWrittenRefinements(refinements, written) {
  if (!written) return;
  for (const [binding, { name }] of refinements ?? []) {
    if (binding.mutable && written.has(name)) refinements.delete(binding);
  }
}
