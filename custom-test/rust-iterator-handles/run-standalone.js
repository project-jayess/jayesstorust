import { fileURLToPath } from "node:url";
import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_rust_ranges",
  () => fileURLToPath(new URL("src/ranges.js", import.meta.url)));
