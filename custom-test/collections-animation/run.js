import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { twoFrameGif } from "../animation-fixture.js";
import { runProbe } from "../run-probe.js";

const scratch = new URL("../../temp/", import.meta.url);
mkdirSync(scratch, { recursive: true });
const cwd = mkdtempSync(fileURLToPath(new URL("collections-animation-", scratch)));
writeFileSync(join(cwd, "frames.gif"), twoFrameGif);
await runProbe(import.meta.url, 42, { project: true, scratch: true, cwd });
