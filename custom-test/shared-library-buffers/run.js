import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "./options.js";

const local = (name) => fileURLToPath(new URL(name, import.meta.url));
const scratch = local("../../temp/");
mkdirSync(scratch, { recursive: true });
const output = mkdtempSync(join(scratch, "shared-buffers-"));
const entry = local("./src/library.js");
const generated = transpileFile(entry, join(output, "source"), options);
assert.equal(existsSync(join(output, "source", "target")), false);
const built = await compileFile(entry, join(output, "native"), options);
for (const key of ["entryPath", "headerPath"]) {
  assert.equal(readFileSync(built[key], "utf8"), readFileSync(generated[key], "utf8"));
}
const host = join(output, process.platform === "win32" ? "host.exe" : "host");
execFileSync("rustc", ["--edition", "2021", local("./src/host.rs"), "-o", host], { stdio: "inherit" });
execFileSync(host, [built.libraryPath], { stdio: "inherit" });
const dist = local("./dist/");
mkdirSync(dist, { recursive: true });
for (const file of [host, built.libraryPath, built.headerPath]) {
  copyFileSync(file, join(dist, basename(file)));
}
console.log(`Probe and library at ${dist}`);
