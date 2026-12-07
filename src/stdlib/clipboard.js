import { nullable } from "../semantic/value-types.js";

const dependency = {
  name: "arboard", alias: "jayess_arboard", location: { version: "=3.7.0", "default-features": false },
  support: [{ module: "jayess_clipboard", source: new URL("../rust/runtime/clipboard.rs", import.meta.url) }],
};

export const clipboardBuiltins = new Map([
  ["readText", [], nullable("string")],
  ["writeText", ["string"], "null"],
  ["clear", [], "null"],
].map(([name, parameterTypes, returnType]) => [
  name, { intrinsic: `clipboard.${name}`, parameterTypes, returnType, dependency },
]));
