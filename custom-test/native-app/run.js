import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const scratch = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(scratch, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, scratch: true, args: ["--scratch", scratch] });
