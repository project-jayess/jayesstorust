import { deepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
for (const name of ["wide", "narrow"]) {
  deepStrictEqual(readFileSync(join(dist, `${name}.png`)), readFileSync(join(dist, `${name}-reference.png`)));
}
console.log(`Verified growth, shrinkage, stretch, and nested reflow in ${dist}`);
