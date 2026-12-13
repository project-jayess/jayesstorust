import { join } from "node:path";
import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

const root = process.platform === "win32" ? "C:\\" : "/";
await runSourceProbe(import.meta.url, "standalone_path_lexical", undefined, join(root, "project", "main.js"));
