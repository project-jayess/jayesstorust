import { typedIntrinsic } from "./typed-intrinsic.js";
import { isJsonValue } from "./json.js";

export const logBuiltins = new Map([
  ...["debug", "info", "warn", "error", "withLevel"].map((name) => [name, {
    intrinsic: `log.${name}`, parameterTypes: name === "withLevel" ? ["string", "string"] : ["string"], returnType: "null",
  }]),
  ["formatJson", typedIntrinsic("log.formatJson", 2, ([level, value], args, fail) => {
    if (level !== "string") fail(args[0], "log.formatJson requires a string level");
    if (!isJsonValue(value)) fail(args[1], "log.formatJson requires a JSON-compatible value");
    return "string";
  })],
]);
