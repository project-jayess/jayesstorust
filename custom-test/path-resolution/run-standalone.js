import { join } from "node:path";
import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_path_resolution", undefined, join("..", "tests", "probe.js"));
