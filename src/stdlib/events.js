import { requireType } from "../semantic/check-expression.js";
import { functionType, sameCallableSignature } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function listenerType(handle, arg, fail) {
  if (handle?.kind !== "eventEmitter") fail(arg, "Expected an event emitter");
  return functionType(handle.payload, "null");
}

const create = {
  parameterTypes: [],
  restType: "any",
  resolveIntrinsic(payload) {
    return { intrinsic: "events.create", returnType: { kind: "eventEmitter", payload } };
  },
};

function listenerOperation(name, returnType, storesListener) {
  const operation = typedIntrinsic(`events.${name}`, 3, ([handle, event, callback], args, fail) => {
    const listener = listenerType(handle, args[0], fail);
    requireType(event, "string", args[1], "Event names", fail);
    if (!sameCallableSignature(callback, listener)) {
      fail(args[2], "Event listeners must match the emitter's payload types and return null");
    }
    if (storesListener && !callback.storageSafe) {
      fail(args[2], "Event listeners require cycle-safe captures");
    }
    return returnType ?? handle;
  });
  return {
    ...operation,
    checkArguments([handle, event, callback], check, fail) {
      const type = check(handle);
      return [type, check(event, "string"), check(callback, listenerType(type, handle, fail))];
    },
  };
}

function validateEmission([handle, , ...payload], args, fail) {
  const { parameters } = listenerType(handle, args[0], fail);
  if (payload.length !== parameters.length) {
    fail(args[1], `Event emission expects ${parameters.length} payload values, got ${payload.length}`);
  }
  for (const [index, type] of payload.entries()) {
    requireType(type, parameters[index], args[index + 2], "Event payloads", fail);
  }
  return "number";
}

export const eventsBuiltins = new Map([
  ["create", create],
  ["on", listenerOperation("on", undefined, true)],
  ["once", listenerOperation("once", undefined, true)],
  ["off", listenerOperation("off", "number", false)],
  ["emit", {
    parameterTypes: ["any", "string"],
    restType: "any",
    resolveIntrinsic(types, args, fail) {
      return { intrinsic: "events.emit", returnType: validateEmission(types, args, fail) };
    },
  }],
  ["listenerCount", typedIntrinsic("events.listenerCount", 2, ([handle, name], args, fail) => {
    listenerType(handle, args[0], fail);
    requireType(name, "string", args[1], "Event names", fail);
    return "number";
  })],
]);
