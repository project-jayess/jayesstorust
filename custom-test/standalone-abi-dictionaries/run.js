import { runAbiProbe } from "../standalone-compiler/run-abi-probe.js";

await runAbiProbe(new URL("./", import.meta.url), "dictionary");
