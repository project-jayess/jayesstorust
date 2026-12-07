import { mkdirSync, mkdtempSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const scratch = new URL("../../temp/", import.meta.url);
mkdirSync(scratch, { recursive: true });
const cwd = mkdtempSync(fileURLToPath(new URL("background-filesystem-", scratch)));
await runProbe(import.meta.url, 42, { project: true, scratch: true, cwd });
