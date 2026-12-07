import { sameType } from "./value-types.js";

// Growing shapes have no finite result in the current type representation.
const maxReplays = 8;

export function inferRecursiveSeed(fn, argumentTypes) {
  const summarize = (type) => fn.inferRecursiveReturn(argumentTypes, new Set([fn]),
    type === undefined ? undefined : { fn, argumentTypes, type });
  const base = summarize();
  if (base === undefined) return undefined;

  const seen = [base];
  let candidate = base;
  for (let replay = 0; replay < maxReplays; replay++) {
    const next = summarize(candidate);
    if (next === undefined) break;
    if (sameType(next, candidate)) return candidate;
    if (seen.some((type) => sameType(type, next))) break;
    seen.push(next);
    candidate = next;
  }
  return base;
}
