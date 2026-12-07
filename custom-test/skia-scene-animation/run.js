import { deepStrictEqual, notDeepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { twoFrameGif } from "../animation-fixture.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, "frames.gif"), twoFrameGif);
await runProbe(import.meta.url, 42, { project: true, cwd: dist, scratch: true });
const png = (name) => readFileSync(join(dist, `${name}.png`));
deepStrictEqual(png("first"), png("independent"));
deepStrictEqual(png("first"), png("loop"));
deepStrictEqual(png("second"), png("finished"));
notDeepStrictEqual(png("first"), png("second"));
console.log(`Verified frame timing, loop limits, and independent playback in ${dist}`);
