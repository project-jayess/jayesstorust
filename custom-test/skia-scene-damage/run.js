import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
for (const label of ["move", "hide"]) {
  deepStrictEqual(png(`${label}-update`), png(`${label}-full`), label);
}
deepStrictEqual(png("fallback-update"), png("hide-full"));
notDeepStrictEqual(png("move-update"), png("hide-update"));
notDeepStrictEqual(png("overlay"), png("hide-update"));
console.log(`Verified identical PNGs from partial and full redraws in ${dist}`);
