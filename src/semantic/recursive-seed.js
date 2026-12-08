import { sameType } from "./value-types.js";
import { widensScalarFields } from "./recursive-scalar-widening.js";

// Growing shapes have no finite result in the current type representation.
const maxNonWideningChanges = 8;

export function inferRecursiveSeed(fn, argumentTypes, variadic) {
  const summarize = (type) => fn.inferRecursiveReturn(argumentTypes, new Set([fn]),
    type === undefined ? undefined : { fn, argumentTypes, type }, variadic);
  const base = summarize();
  if (base === undefined) return undefined;

  const nonWideningCandidates = [base];
  let candidate = base;
  while (true) {
    const next = summarize(candidate);
    if (next === undefined) break;
    if (sameType(next, candidate)) return candidate;
    // A fixed layout has a finite number of scalar alternatives per field.
    if (!widensScalarFields(candidate, next)) {
      if (nonWideningCandidates.length > maxNonWideningChanges ||
          nonWideningCandidates.some((type) => sameType(type, next))) break;
      nonWideningCandidates.push(next);
    }
    candidate = next;
  }
  return base;
}
