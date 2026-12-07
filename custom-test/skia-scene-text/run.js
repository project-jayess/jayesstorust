import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
notDeepStrictEqual(png("original"), png("updated"));
notDeepStrictEqual(png("updated"), png("hidden"));
deepStrictEqual(png("updated"), png("reference"));
console.log(`Verified text rendering and stable-ID updates in ${dist}`);
