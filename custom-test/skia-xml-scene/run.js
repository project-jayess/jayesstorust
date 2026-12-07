import { deepStrictEqual, strictEqual } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist });
const png = readFileSync(join(dist, "xml-automatic.png"));
strictEqual(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
strictEqual(png.readUInt32BE(16), 320);
strictEqual(png.readUInt32BE(20), 180);
deepStrictEqual(png, readFileSync(join(dist, "xml-redrawn.png")));
console.log(`Verified the automatic and explicit XML redraws match in ${dist}`);
