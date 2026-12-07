import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
const original = png("original");
for (const name of ["without-capsule", "without-triangle", "updated"]) {
  notDeepStrictEqual(png(name), original, name);
}
deepStrictEqual(png("rejected"), original);
deepStrictEqual(png("updated"), png("full"));
console.log(`Verified shape rendering and outlined redraws in ${dist}`);
