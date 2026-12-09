import { recordType, sequenceType } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

const watcher = "watchHandle";
const event = recordType([["type", "string"], ["path", "string"]]);
const target = (name, parameterTypes, returnType) => ({ intrinsic: `watch.${name}`, parameterTypes, returnType });
const options = typedIntrinsic("watch.watch", 2, ([path, settings], args, fail) => {
  requireType(path, "string", args[0], "Watch paths", fail);
  if (settings !== "null" && (settings?.kind !== "record" || publicFieldSlots(settings).length)) {
    fail(args[1], "watch.watch options must be null or an empty object");
  }
  return watcher;
});

export const watchBuiltins = new Map([
  ["watch", { ...target("watch", ["string"], watcher), overloads: new Map([[2, options]]) }],
  ["poll", target("poll", [watcher], sequenceType(event))],
  ["close", target("close", [watcher], "null")],
  ["isWatcher", target("isWatcher", ["any"], "boolean")],
]);
