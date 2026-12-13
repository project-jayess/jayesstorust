import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_iter_callbacks");
