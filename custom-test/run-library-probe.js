import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";

export async function runLibraryProbe(moduleUrl, options) {
  const local = (path) => fileURLToPath(new URL(path, moduleUrl));
  const scratch = fileURLToPath(new URL("../temp/", import.meta.url));
  mkdirSync(scratch, { recursive: true });
  const work = mkdtempSync(join(scratch, "shared-library-"));
  const entry = local("./src/library.js");
  const sourceOnly = join(work, "source");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const built = await compileFile(entry, join(work, "native"), options);
  for (const key of ["entryPath", "manifestPath", "headerPath"]) {
    assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
  }
  const host = join(work, process.platform === "win32" ? "host.exe" : "host");
  execFileSync("rustc", ["--edition", "2021", local("./src/host.rs"), "-o", host]);
  const dist = local("./dist/");
  mkdirSync(dist, { recursive: true });
  for (const file of [host, built.libraryPath, built.headerPath]) {
    copyFileSync(file, join(dist, basename(file)));
  }
  execFileSync(join(dist, basename(host)), { stdio: "inherit" });
  console.log(`Probe and library at ${dist}`);
}
