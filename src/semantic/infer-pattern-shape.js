import { projectPattern } from "./check-pattern.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { inferValueType } from "./infer-aggregate-shape.js";
import { probeProjection } from "./probe-projection.js";

export function inferPatternShape(pattern, type, context, { assignment = false } = {}) {
  if (type === undefined) return undefined;
  const inferred = new Map();
  const names = new Map();
  const scope = assignment ? context : context.withBindings(names);
  const options = context.partialAggregates
    ? { deferType: (value) => inferValueType(value) === undefined, readEntry: probeProjection } : undefined;
  return probeProjection((unknown) => {
    const check = (node) => inferExpressionShape(node, scope) ?? unknown();
    projectPattern(pattern, type, check, unknown, (target, projected) => {
      inferred.set(target, projected);
      if (!assignment) names.set(target.name, projected);
    }, options);
    return inferred;
  });
}
