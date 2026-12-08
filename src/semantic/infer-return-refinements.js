import { guardOutcomes, nullComparisonRefinement } from "./guard-refinements.js";
import { next } from "./control-flow-effects.js";

export function inferReturnGuards(condition, context, written) {
  return guardOutcomes(condition, (test, truth) => {
    const comparison = nullComparisonRefinement(test, truth, (node) => context.lookup(node.name));
    if (!comparison) return undefined;
    const { identifier: { name }, refinement } = comparison;
    if (!context.ownsGuardedBinding(name) || written?.has(name)) return undefined;
    return { binding: name, refinement };
  });
}

export function inferGuardedReturns(statement, visit, context, written) {
  const { truthy, falsy } = inferReturnGuards(statement.condition, context, written);
  const yes = visit(statement.consequent, truthy);
  const no = visit(statement.alternate ?? [], falsy);
  if (yes === undefined || no === undefined) return undefined;
  if (!(yes & next)) context.applyRefinements(falsy);
  else if (!(no & next)) context.applyRefinements(truthy);
  return yes | no;
}
