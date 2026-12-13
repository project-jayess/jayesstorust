import { fileURLToPath } from "node:url";
import { buildAbiProbe } from "../standalone-compiler/abi-probe.js";

export const entry = fileURLToPath(new URL("./src/library.js", import.meta.url));

export function buildAggregateProbe(compiler, work) {
  return buildAbiProbe(compiler, work, import.meta.url, "aggregate");
}
