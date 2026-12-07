import { bytesBuiltins } from "./bytes.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const operation = (name, parameterTypes) =>
  [name, { intrinsic: `buffer.${name}`, parameterTypes, returnType: "bytes" }];

export const bufferBuiltins = new Map([
  operation("create", ["number"]),
  operation("fromBytes", ["bytes"]),
  operation("toBytes", ["bytes"]),
  ["length", bytesBuiltins.get("length")],
  operation("read", ["bytes", "number", "number"]),
  operation("write", ["bytes", "number", "bytes"]),
  ["concat", typedIntrinsic("buffer.concat", 1, ([input], [arg], fail) => {
    const buffers = input?.kind === "array" ? input.fields.every(([, field]) => field === "bytes")
      : ["sequence", "vector"].includes(input?.kind) && input.element === "bytes";
    if (!buffers) fail(arg, "buffer.concat requires an array of bytes");
    return "bytes";
  })],
]);
