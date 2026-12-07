import { processBuiltins } from "./process.js";

export const systemBuiltins = new Map([
  ["args", processBuiltins.get("argv")],
  ...["cwd", "getEnv", "hasEnv"].map((name) => [name, processBuiltins.get(name)]),
  ["exitCode", { intrinsic: "system.exitCode", parameterTypes: ["number"], returnType: "number" }],
]);
