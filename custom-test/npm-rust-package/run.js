import { copyFileSync, cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const scratch = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(scratch, { recursive: true });
const cwd = mkdtempSync(join(scratch, "npm-rust-package-"));
const entry = join(cwd, "main.js");
copyFileSync(new URL("./src/main.js", import.meta.url), entry);
cpSync(new URL("./package/", import.meta.url), join(cwd, "node_modules", "@jayess-probe", "math"), { recursive: true });
await runProbe(import.meta.url, 42, { entry, cwd, project: true, scratch: true });
