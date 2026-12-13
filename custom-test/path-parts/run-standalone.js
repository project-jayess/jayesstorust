import { join } from "node:path";
import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

const root = process.platform === "win32" ? "C:\\" : "/";
await runSourceProbe(import.meta.url, "standalone_path_parts", undefined, join(root, "project", "archive.tar.gz"));
