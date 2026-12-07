import { nullable } from "../semantic/value-types.js";

const output = (operation, parameter) => ({
  intrinsic: operation, parameterTypes: [parameter], returnType: "null",
});

export const consoleBuiltins = new Map([
  ["print", output("console.stdoutLine", "scalar")],
  ["log", output("console.stdoutLine", "scalar")],
  ["error", output("console.stderrLine", "scalar")],
  ["write", output("console.stdout", "string")],
  ["writeLine", output("console.stdoutLine", "string")],
  ["readStdin", { intrinsic: "console.readStdin", parameterTypes: [], returnType: "string" }],
  ["readLine", { intrinsic: "console.readLine", parameterTypes: [], returnType: nullable("string") }],
  ["prompt", { intrinsic: "console.prompt", parameterTypes: ["string"], returnType: nullable("string") }],
]);

