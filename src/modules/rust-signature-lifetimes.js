import { splitRustTypeList } from "./rust-tuple-types.js";

const lifetime = /^'[A-Za-z_]\w*$/u;

export function rustLifetimeParameters(generics, whereClause) {
  const parameters = generics === undefined ? [] : splitRustTypeList(generics);
  const predicates = whereClause === undefined ? [] : splitRustTypeList(whereClause);
  if (!parameters || !predicates || (generics !== undefined && !parameters.length)) return undefined;
  const lifetimes = new Map();
  const constraints = [];
  for (const parameter of parameters) {
    const [name, bounds] = parameter.split(":").map((part) => part.trim());
    if (!lifetime.test(name) || name === "'static" || name === "'_" || lifetimes.has(name)) return undefined;
    lifetimes.set(name, "'_");
    if (bounds !== undefined) constraints.push(parameter);
  }
  const outlives = new Map();
  const declared = (name) => name === "'static" || lifetimes.has(name);
  for (const predicate of [...constraints, ...predicates]) {
    const parts = predicate.split(":").map((part) => part.trim());
    const [name, text] = parts;
    if (parts.length !== 2 || !declared(name)) return undefined;
    for (const bound of text.split("+").map((part) => part.trim())) {
      if (!declared(bound)) return undefined;
      const dependents = outlives.get(bound) ?? [];
      dependents.push(name);
      outlives.set(bound, dependents);
    }
  }
  const pending = ["'static"];
  for (const bound of pending) {
    for (const name of outlives.get(bound) ?? []) {
      if (lifetimes.get(name) !== "'_") continue;
      lifetimes.set(name, "'static");
      pending.push(name);
    }
  }
  return lifetimes;
}

export function eraseRustSignatureLifetimes(type, lifetimes) {
  return type
    .replace(/&\s*('[A-Za-z_]\w*)\s*/gu, (reference, name) => lifetimes.get(name) === "'_" ? "&" : reference)
    .replace(/'[A-Za-z_]\w*/gu, (name) => lifetimes.get(name) ?? name);
}
