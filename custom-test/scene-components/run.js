import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
