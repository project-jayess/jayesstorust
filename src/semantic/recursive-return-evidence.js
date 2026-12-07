import { inferExpressionShape } from "./infer-expression-shape.js";
import { mergeAggregateEvidence } from "./infer-aggregate-shape.js";
import { isAggregateType, isFunctionType, isNativeHandleType, isScalarStorage, joinTypes, valueAlternatives } from "./value-types.js";

function hasKnownShape(type) {
  return valueAlternatives(type).every((item) => {
    if (isScalarStorage(item)) return true;
    if (isFunctionType(item)) {
      return item.storageSafe === true && item.parameters.every(hasKnownShape) && hasKnownShape(item.result);
    }
    if (isAggregateType(item)) return item.fields.every(([, field]) => hasKnownShape(field));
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
    collectRecursiveReturnEvidence(node.consequent, context, returns);
    collectRecursiveReturnEvidence(node.alternate, context, returns);
  } else if (valueAlternatives(type).every(isAggregateType)) {
    returns.push(type);
  }
}

export function summarizeRecursiveReturns(returns) {
  const known = returns.filter(hasKnownShape);
  if (known.length) return joinTypes(known);

  // Complete return paths take precedence over evidence from individual slots.
  const merged = mergeAggregateEvidence(returns.flatMap(valueAlternatives));
  return hasKnownShape(merged) ? merged : undefined;
}
