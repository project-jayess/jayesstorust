import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "./options.js";

const local = (path) => fileURLToPath(new URL(path, import.meta.url));
const scratch = local("../../temp/");
mkdirSync(scratch, { recursive: true });
const work = mkdtempSync(join(scratch, "shared-unit-"));
const entry = local("./src/library.js");
const source = join(work, "source");
const generated = transpileFile(entry, source, options);
assert.equal(existsSync(join(source, "target")), false);
const built = await compileFile(entry, join(work, "native"), options);
for (const key of ["entryPath", "headerPath"]) {
  assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
}
const host = join(work, process.platform === "win32" ? "host.exe" : "host");
execFileSync("rustc", ["--edition", "2021", local("./src/host.rs"), "-o", host]);
execFileSync(host, [built.libraryPath], { stdio: "inherit", timeout: 10000 });
const dist = local("./dist/");
mkdirSync(dist, { recursive: true });
for (const file of [host, built.libraryPath, built.headerPath]) {
  copyFileSync(file, join(dist, basename(file)));
}
console.log(`Probe, library, and header at ${dist}`);
