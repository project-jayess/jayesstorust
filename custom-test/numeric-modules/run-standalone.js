import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_numeric_modules", undefined, "3\n-1\n2\n42");
