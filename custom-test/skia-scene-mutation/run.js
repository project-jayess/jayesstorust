import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist });
const png = (name) => readFileSync(join(dist, `${name}.png`));
notDeepStrictEqual(png("before"), png("moved"));
notDeepStrictEqual(png("moved"), png("after"));
deepStrictEqual(png("after"), png("rejected"));
deepStrictEqual(png("before"), png("copy"));
console.log(`Verified Skia redraw, rollback and canvas independence in ${dist}`);
