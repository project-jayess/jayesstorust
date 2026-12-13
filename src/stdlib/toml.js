import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { tomlVersion } from "../rust/toml-values.js";

export const tomlDependency = {
  name: "toml", alias: "jayess_toml", location: { version: tomlVersion },
};

const stringify = typedIntrinsic("toml.stringify", 1, ([type], [arg], fail) => {
  if (!["record", "dictionary"].includes(type?.kind) && type !== "jsonValue") {
    fail(arg, "toml.stringify requires a configuration object");
  }
  if (!isJsonValue(type)) fail(arg, "toml.stringify requires JSON-compatible fields");
  return "string";
});

export const tomlBuiltins = new Map([
  ["parse", { intrinsic: "toml.parse", parameterTypes: ["string"], returnType: "jsonValue", dependency: tomlDependency }],
  ["stringify", {
    ...stringify,
    resolveIntrinsic(types, args, fail) {
      return { ...stringify.resolveIntrinsic(types, args, fail), dependency: tomlDependency };
    },
  }],
]);
