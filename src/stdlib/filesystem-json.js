import { requireType } from "../semantic/check-expression.js";
import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const filesystemJsonBuiltins = [
  ["readJsonSync", {
    intrinsic: "fs.readJsonSync", parameterTypes: ["string"],
    returnType: "jsonValue", requiresJsonRuntime: true,
  }],
  ["writeJsonSync", typedIntrinsic("fs.writeJsonSync", 2, ([path, value], args, fail) => {
    requireType(path, "string", args[0], "JSON file paths", fail);
    if (!isJsonValue(value)) fail(args[1], "Writing JSON files requires a JSON-compatible value");
    return "null";
  })],
];
