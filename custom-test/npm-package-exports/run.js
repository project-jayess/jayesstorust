import { copyFileSync, cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const cwd = mkdtempSync(join(temporary, "npm-package-exports-"));
const entry = join(cwd, "main.js");
copyFileSync(new URL("./src/main.js", import.meta.url), entry);
cpSync(new URL("./package/", import.meta.url), join(cwd, "node_modules", "@jayess-probe", "scores"), { recursive: true });
await runProbe(import.meta.url, 42, { entry, cwd, project: true, scratch: true });
