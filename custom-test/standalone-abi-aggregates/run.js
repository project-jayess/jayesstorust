import { runAbiProbe } from "../standalone-compiler/run-abi-probe.js";

await runAbiProbe(import.meta.url, "aggregate");
