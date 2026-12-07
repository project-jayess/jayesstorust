import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType, sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function arrayPlan(type) {
  return ["array", "sequence", "vector"].includes(type?.kind) ? iterationPlan("of", type) : undefined;
}

function isRow(type) {
  if (isUnionType(type)) return type.members.every(isRow);
  const plan = arrayPlan(type);
  return plan !== undefined && (plan.element === "string" || plan.iteration.types?.length === 0);
}

export const csvBuiltins = new Map([
  ["parse", { intrinsic: "csv.parse", parameterTypes: ["string"], returnType: sequenceType(sequenceType("string")) }],
  ["stringify", typedIntrinsic("csv.stringify", 1, ([type], [arg], fail) => {
    const rows = arrayPlan(type);
    if (!rows || (rows.iteration.types?.length !== 0 && !isRow(rows.element))) {
      fail(arg, "csv.stringify requires an array of rows containing strings");
    }
    return "string";
  })],
]);
