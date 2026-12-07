import { iterationPlan } from "../semantic/check-iteration.js";
import { requireType } from "../semantic/check-expression.js";
import { isStringRecord, stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function checkChildren(children, arg, fail) {
  if (["array", "sequence", "vector"].includes(children?.kind)) {
    const plan = iterationPlan("of", children);
    if (plan.element === "string" || plan.iteration.types?.length === 0) return;
  }
  fail(arg, "HTML children require an array of strings");
}

export const htmlBuiltins = new Map([
  ...["escapeText", "escapeAttribute", "sanitizeSubset"].map((name) =>
    [name, { intrinsic: `html.${name}`, parameterTypes: ["string"], returnType: "string" }]),
  ["fragment", typedIntrinsic("html.fragment", 1, ([children], [arg], fail) => {
    checkChildren(children, arg, fail);
    return "string";
  })],
  ["tag", typedIntrinsic("html.tag", 3, ([name, attributes, children], args, fail) => {
    requireType(name, "string", args[0], "HTML tag names", fail);
    if (!isStringRecord(attributes)) requireType(attributes, stringDictionary, args[1], "HTML attributes", fail);
    checkChildren(children, args[2], fail);
    return "string";
  })],
]);
