import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
let previous = png("all");
deepStrictEqual(png("rejected"), previous);
for (const name of ["line", "path", "arch", "dot"]) {
  const updated = png(`without-${name}`);
  notDeepStrictEqual(updated, previous, name);
  previous = updated;
}
deepStrictEqual(previous, png("empty"));
console.log(`Verified all four shapes and mutation rollback in ${dist}`);
