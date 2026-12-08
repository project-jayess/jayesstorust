import { inferExpressionShape } from "./infer-expression-shape.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { mergeAggregateEvidence, sameFixedLayout } from "./infer-aggregate-shape.js";
import { isAggregateType, isFunctionType, isNativeHandleType, isScalarStorage, joinTypes, valueAlternatives } from "./value-types.js";

export function hasKnownShape(type) {
  return valueAlternatives(type).every((item) => {
    if (isScalarStorage(item)) return true;
    if (isFunctionType(item)) {
      return item.storageSafe === true && item.parameters.every(hasKnownShape) && hasKnownShape(item.result);
    }
    if (isAggregateType(item)) return storedFields(item).every(([, field]) => hasKnownShape(field));
    if (["sequence", "vector", "dictionary", "channel", "iterator"].includes(item?.kind)) {
      return hasKnownShape(item.element);
    }
    if (["asyncTask", "threadHandle"].includes(item?.kind)) return hasKnownShape(item.result);
    if (item?.kind === "eventEmitter") return item.payload.every(hasKnownShape);
    return isNativeHandleType(item);
  });
}

export function collectRecursiveReturnEvidence(node, context, returns) {
  const type = inferExpressionShape(node, context);
  if (hasKnownShape(type)) returns.push(type);
  else if (node.kind === "conditional") {
    collectRecursiveReturnEvidence(node.consequent, context.guardedScope?.(node.condition, true) ?? context, returns);
    collectRecursiveReturnEvidence(node.alternate, context.guardedScope?.(node.condition, false) ?? context, returns);
  } else {
    returns.push(...valueAlternatives(type).filter((shape) => isAggregateType(shape) || hasKnownShape(shape)));
  }
}

export function summarizeRecursiveReturns(returns) {
  const known = [];
  const partial = [];
  for (const shape of returns.flatMap(valueAlternatives)) {
    if (hasKnownShape(shape)) known.push(shape);
    else if (isAggregateType(shape)) partial.push(shape);
  }

  const layouts = [];
  for (const shape of partial) {
    // A complete return only supersedes partial evidence for its own layout.
    if (known.some((candidate) => sameFixedLayout(candidate, shape))) continue;
    const group = layouts.find(([first]) => sameFixedLayout(first, shape));
    if (group) group.push(shape);
    else layouts.push([shape]);
  }

  for (const group of layouts) {
    const merged = mergeAggregateEvidence(group);
    if (hasKnownShape(merged)) known.push(merged);
  }
  return known.length ? joinTypes(known) : undefined;
}
