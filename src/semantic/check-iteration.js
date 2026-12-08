import { checkExpression } from "./check-expression.js";
import { isAggregateType, isUnionType, joinTypes } from "./value-types.js";

export function checkIteration(statement, context) {
  const type = checkExpression(statement.iterable, context);
  const plan = requireIterationPlan(statement, type, context.fail);
  statement.iteration = plan.iteration;
  statement.value.type = plan.element;
}

export function requireIterationPlan(statement, type, fail) {
  const plan = iterationPlan(statement.mode, type);
  if (!plan) fail(statement.iterable, statement.mode === "in"
    ? "For-in requires an array or object" : "For-of requires an array, string, sequence, or iterator");
  return plan;
}

export function iterationPlan(mode, type) {
  if (mode === "in") {
    if (type?.kind === "dictionary") {
      return { iteration: { kind: "dictionaryKeys" }, element: "string" };
    }
    if (type?.restMinimum !== undefined) return { iteration: { kind: "vectorKeys" }, element: "string" };
    if (!isAggregateType(type)) return undefined;
    return { iteration: { kind: "keys", keys: type.fields.map(([key]) => String(key)), sparse: type.sparse }, element: "string" };
  }
  if (type === "string") {
    return { iteration: { kind: "characters" }, element: "string" };
  }
  if (isUnionType(type)) {
    const alternatives = type.members.map((member) => iterationPlan(mode, member));
    if (alternatives.includes(undefined)) return undefined;
    return { iteration: { kind: "mixed", type, alternatives }, element: joinTypes(alternatives.map((plan) => plan.element)) };
  }
  if (["sequence", "vector", "iterator"].includes(type?.kind)) {
    return { iteration: { kind: type.kind }, element: type.element };
  }
  if (type?.kind !== "array") return undefined;
  const types = type.fields.map(([, type]) => type);
  return { iteration: { kind: "elements", types }, element: joinTypes(types) };
}
