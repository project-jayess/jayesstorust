import { iterationPlan } from "../semantic/check-iteration.js";
import { functionType, isFunctionType, nullable, recordType, sameType, sequenceType } from "../semantic/value-types.js";
import { assertBuiltins } from "./assert.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";

const testCase = recordType([["name", "string"], ["fn", functionType([], "null")]]);
const result = recordType([
  ["name", "string"], ["passed", "boolean"], ["failed", "boolean"],
  ["error", nullable("string")], ["durationMillis", "number"],
]);
const summary = recordType([
  ["total", "number"], ["passed", "number"], ["failed", "number"], ["results", sequenceType(result)],
]);

export const testBuiltins = new Map([
  ...["equal", "notEqual", "ok", "throws"].map((name) =>
    [`assert${name[0].toUpperCase()}${name.slice(1)}`, assertBuiltins.get(name)]),
  ["test", typedIntrinsic("test.test", 2, ([name, callback], args, fail) => {
    if (name !== "string") fail(args[0], "test.test requires a string name");
    if (!isFunctionType(callback) || callback.parameters.length) {
      fail(args[1], "test.test requires a zero-argument callback");
    }
    requireStringTaskRejections(callback.result, args[1], "test.test", fail);
    return testCase;
  })],
  ["run", typedIntrinsic("test.run", 1, ([cases], [arg], fail) => {
    const supported = ["array", "sequence", "vector"].includes(cases?.kind);
    const empty = cases?.kind === "array" && cases.fields.length === 0;
    if (!supported || (!empty && !sameType(iterationPlan("of", cases).element, testCase))) {
      fail(arg, "test.run requires an array of test cases");
    }
    return { kind: "asyncTask", result: summary };
  })],
]);
