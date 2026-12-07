import { requireType } from "../semantic/check-expression.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { isJsonValue } from "./json.js";
import { tomlDependency } from "./toml.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const loaders = ["load", "loadJson", "loadToml", "loadIni", "loadDotenv"].map((name) => [`${name}Sync`, {
  intrinsic: `config.${name}Sync`, parameterTypes: ["string"], returnType: "jsonValue",
  ...(["load", "loadToml"].includes(name) && { dependency: tomlDependency }),
}]);

function objectOperation(name, arity) {
  return [name, typedIntrinsic(`config.${name}`, arity, ([base, second, fallback], args, fail) => {
    const requireObject = (type, node) => {
      if (type !== "jsonValue" && (!["record", "dictionary"].includes(type?.kind) || !isJsonValue(type))) {
        fail(node, `config.${name} requires a configuration object`);
      }
    };
    requireObject(base, args[0]);
    if (name === "merge") requireObject(second, args[1]);
    else requireType(second, "string", args[1], "Configuration keys", fail);
    if (name === "get" && !isJsonValue(fallback)) fail(args[2], "Configuration fallbacks must be JSON-compatible");
    return "jsonValue";
  })];
}

export const configBuiltins = new Map([
  ...loaders, ...deferredBuiltins(loaders),
  objectOperation("merge", 2), objectOperation("get", 3), objectOperation("requireKey", 2),
]);
