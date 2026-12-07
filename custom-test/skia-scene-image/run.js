import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
deepStrictEqual(png("snapshot"), png("red-reference"));
deepStrictEqual(png("updated"), png("blue-reference"));
notDeepStrictEqual(png("snapshot"), png("updated"));
console.log(`Verified immutable scene snapshots and image updates in ${dist}`);
