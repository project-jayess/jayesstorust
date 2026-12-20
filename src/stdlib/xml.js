import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { xmlDependency } from "../rust/xml-data-runtime.js";

export const xmlBuiltins = new Map([
  ["isMarkup", { intrinsic: "xml.isMarkup", parameterTypes: ["any"], returnType: "boolean" }],
  ["parse", { intrinsic: "xml.parse", parameterTypes: ["string"], returnType: "jsonValue", dependency: xmlDependency }],
  ["stringify", typedIntrinsic("xml.stringify", 1, ([type], [node], fail) => {
    if (type !== "jsonValue" && (!["record", "dictionary"].includes(type?.kind) || !isJsonValue(type))) {
      fail(node, "xml.stringify requires a JSON-compatible node object");
    }
    return "string";
  })],
]);
