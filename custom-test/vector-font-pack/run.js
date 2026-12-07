import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { findVectorFont } from "../vector-font/fixture.js";

const font = process.argv[2] ?? findVectorFont();
if (!font) throw new Error("Pass a path to a TTF or OTF font.");
const scratch = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(scratch, { recursive: true });
const project = mkdtempSync(join(scratch, "vector-font-pack-"));
const cwd = join(project, "runtime");
mkdirSync(cwd);
const asset = `fixture${extname(font).toLowerCase()}`;
copyFileSync(font, join(project, asset));
const entry = join(project, "main.js");
const source = readFileSync(new URL("./src/main.js", import.meta.url), "utf8");
writeFileSync(entry, source.replaceAll("fixture.ttf", asset));
await runProbe(import.meta.url, 42, { project: true, scratch: true, cwd, entry });
