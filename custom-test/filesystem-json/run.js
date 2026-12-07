import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const root = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(root, { recursive: true });
const cwd = mkdtempSync(join(root, "filesystem-json-"));
await runProbe(import.meta.url, 42, { project: true, scratch: true, cwd });
