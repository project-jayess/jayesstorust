import { requireType } from "../semantic/check-expression.js";
import { canAssign, functionType, isFunctionType } from "../semantic/value-types.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";
import { expressRequest } from "./express-request.js";

export const expressHandlerParameters = [expressRequest, "expressReply"];
export const expressNext = functionType([], "null");

function handlerTypes(error) {
  return [...(error ? ["string"] : []), ...expressHandlerParameters];
}

function checkHandler(type, arg, parameters, fail) {
  if (!isFunctionType(type) || ![parameters.length, parameters.length + 1].includes(type.parameters.length) ||
      !type.parameters.every((parameter, index) => canAssign(parameters[index] ?? expressNext, parameter))) {
    fail(arg, "Express handlers require request and response parameters and may accept next");
  }
  if (!type.storageSafe) fail(arg, "Express handlers require cycle-safe captures");
  requireStringTaskRejections(type.result, arg, "Express handler", fail);
}

function layer(name, paths, { route = false, error = false } = {}) {
  const parameters = handlerTypes(error);
  const context = { ...functionType([...parameters, expressNext], "null"), allowParameterPrefix: true };
  return {
    parameterTypes: Array(paths + 1).fill("any"),
    ...(route && { restType: "any" }),
    checkArguments(args, check) {
      return args.map((arg, index) => check(arg, index < paths ? "string" : context));
    },
    resolveIntrinsic(types, args, fail) {
      for (let index = 0; index < paths; index++) requireType(types[index], "string", args[index], "Express paths", fail);
      for (const [index, type] of types.entries()) {
        if (index < paths || (!error && ["expressBodyParser", "expressMiddleware"].includes(type)) ||
            (name === "use" && type === "expressRouter")) continue;
        checkHandler(type, args[index], parameters, fail);
      }
      return { intrinsic: `express.app.${name}`, returnType: "null" };
    },
  };
}

function scoped(name, error = false) {
  return { ...layer(name, 0, { error }), overloads: new Map([[2, layer(name, 1, { error })]]) };
}

export const expressLayers = new Map([
  ...["get", "post", "put", "patch", "delete", "head", "options"].map((method) => [method, layer(method, 1, { route: true })]),
  ["route", layer("route", 2, { route: true })],
  ["use", scoped("use")], ["onError", scoped("onError", true)],
]);
