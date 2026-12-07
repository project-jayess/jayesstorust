import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { twoFrameGif } from "../animation-fixture.js";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, "frames.gif"), twoFrameGif);
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
deepStrictEqual(png("initial"), png("paused"));
deepStrictEqual(png("finished"), png("red"));
notDeepStrictEqual(png("initial"), png("finished"));
console.log(`Verified animation ranges, timing overrides, and pause in ${dist}`);
