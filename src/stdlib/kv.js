import { requireType } from "../semantic/check-expression.js";
import { nullable, sequenceType } from "../semantic/value-types.js";
import { capStdDependency } from "./cap-std-dependency.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

const store = "kvHandle";
const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `kv.${name}`, parameterTypes, returnType, dependency: capStdDependency }];

const open = operation("open", ["string"], store)[1];
const openOptions = typedIntrinsic("kv.open", 2, ([path, options], args, fail) => {
  requireType(path, "string", args[0], "Store roots", fail);
  if (options !== "null" && (options?.kind !== "record" || publicFieldSlots(options).length)) {
    fail(args[1], "kv.open options must be null or an empty object");
  }
  return store;
});
const set = typedIntrinsic("kv.setSync", 3, ([handle, key, value], args, fail) => {
  requireType(handle, store, args[0], "Store handles", fail);
  requireType(key, "string", args[1], "Store keys", fail);
  if (!isJsonValue(value)) fail(args[2], "kv.set requires a JSON-compatible value");
  return "null";
});
const synchronous = [
  operation("getSync", [store, "string"], nullable("jsonValue")),
  operation("hasSync", [store, "string"], "boolean"),
  operation("deleteKeySync", [store, "string"], "boolean"),
  operation("keysSync", [store], sequenceType("string")),
  ["setSync", { ...set, resolveIntrinsic(types, args, fail) {
    return { ...set.resolveIntrinsic(types, args, fail), dependency: capStdDependency };
  } }],
];

export const kvBuiltins = new Map([
  ["isStore", { intrinsic: "kv.isStore", parameterTypes: ["any"], returnType: "boolean" }],
  ["open", { ...open, overloads: new Map([[2, {
    ...openOptions, resolveIntrinsic(types, args, fail) {
      return { ...openOptions.resolveIntrinsic(types, args, fail), dependency: capStdDependency };
    },
  }]]) }],
  ...synchronous, ...deferredBuiltins(synchronous),
]);
