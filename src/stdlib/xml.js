import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const dependency = { name: "roxmltree", alias: "roxmltree", location: { version: "=0.21.1" } };

export const xmlBuiltins = new Map([
  ["isMarkup", { intrinsic: "xml.isMarkup", parameterTypes: ["any"], returnType: "boolean" }],
  ["parse", { intrinsic: "xml.parse", parameterTypes: ["string"], returnType: "jsonValue", dependency }],
  ["stringify", typedIntrinsic("xml.stringify", 1, ([type], [node], fail) => {
    if (type !== "jsonValue" && (!["record", "dictionary"].includes(type?.kind) || !isJsonValue(type))) {
      fail(node, "xml.stringify requires a JSON-compatible node object");
    }
    return "string";
  })],
]);
