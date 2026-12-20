import { canAssign, functionType, isFunctionType, recordType } from "../semantic/value-types.js";
import { checkServerOptions } from "./http-server-options.js";
import { expressTransportDependencies } from "./express-transport-dependencies.js";

export const expressStopType = functionType([], "null", true);
const readyTypes = ["number", expressStopType];
const readyContext = { ...functionType(readyTypes, "null"), allowParameterPrefix: true };
const serverControls = new Map([["maxConcurrentRequests", "number"], ["handlerTimeoutMillis", "number"],
  ["shutdownTimeoutMillis", "number"], ["headerTimeoutMillis", "number"], ["bodyTimeoutMillis", "number"],
  ["uploads", "expressUploads"]]);

function listen(arity) {
  return {
    parameterTypes: Array(arity).fill("any"),
    checkArguments(args, check) { return args.map((arg, index) => check(arg, index === 1 ? readyContext : undefined)); },
    resolveIntrinsic([options, ready], args, fail) {
      if (options !== "number") {
        if (options?.kind !== "record" || options.sparse) checkServerOptions(options, args[0], fail);
        for (const [name, type] of options.fields) {
          if (serverControls.has(name) && type !== serverControls.get(name)) {
            fail(args[0], name === "uploads" ? "uploads requires a multipart configuration" : `${name} requires a number`);
          }
        }
        checkServerOptions(recordType(options.fields.filter(([name]) => !serverControls.has(name))), args[0], fail);
      }
      if (ready && (!isFunctionType(ready) || ready.parameters.length > readyTypes.length ||
          !ready.parameters.every((type, index) => canAssign(readyTypes[index], type)) || ready.result?.kind === "asyncTask")) {
        fail(args[1], "Express listen requires a synchronous callback with optional port and stop arguments");
      }
      return { intrinsic: "express.app.listen", returnType: "number", dependencies: expressTransportDependencies, throws: ready?.throws };
    },
    synchronousCallback: 1,
  };
}

export const expressListen = { ...listen(1), overloads: new Map([[2, listen(2)]]) };
