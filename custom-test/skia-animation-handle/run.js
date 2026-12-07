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
deepStrictEqual(png("initial"), png("independent"));
notDeepStrictEqual(png("initial"), png("advanced"));
console.log(`Verified a shared animation handle and independent playback in ${dist}`);
