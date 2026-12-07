import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const root = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(root, { recursive: true });
const scratch = mkdtempSync(join(root, "filesystem-temp-"));
const env = { ...process.env, TMP: scratch, TEMP: scratch, TMPDIR: scratch };
await runProbe(import.meta.url, 42, { project: true, scratch: true, env });
