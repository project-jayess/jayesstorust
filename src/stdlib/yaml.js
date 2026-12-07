import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const yamlBuiltins = new Map([
  ["parse", { intrinsic: "yaml.parse", parameterTypes: ["string"], returnType: "jsonValue" }],
  ["stringify", typedIntrinsic("yaml.stringify", 1, ([type], [node], fail) => {
    if (type !== "jsonValue" && (!["record", "dictionary"].includes(type?.kind) || !isJsonValue(type))) {
      fail(node, "yaml.stringify requires a JSON-compatible configuration object");
    }
    return "string";
  })],
]);
