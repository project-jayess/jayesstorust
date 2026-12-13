import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

export const libraryEntry = fileURLToPath(new URL("src/library.js", import.meta.url));

export function buildLibraryProbe(compiler, work) {
  const source = join(work, "library-source");
  const output = join(work, "library-native");
  const [entryPath, libraryPath] = execFileSync(compiler, [libraryEntry, source, output], {
    encoding: "utf8", timeout: 120000,
  }).trim().split(/\r?\n/u);
  for (const part of ["Cargo.toml", "src/lib.rs", "jayess.h"]) {
    assert.deepEqual(readFileSync(join(source, part)), readFileSync(join(output, part)));
  }
  assert.equal(existsSync(join(source, "target")), false);
  assert.equal(basename(entryPath), "lib.rs");
  assert.match(basename(libraryPath), /^(?:lib)?jayess_program-1\.2\.3\.(dll|so|dylib)$/u);
  const host = join(work, process.platform === "win32" ? "host.exe" : "host");
  const filename = fileURLToPath(new URL("src/host.rs", import.meta.url));
  execFileSync("rustc", ["--edition", "2021", filename, "-o", host]);
  assert.equal(execFileSync(host, [libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
  return { host, libraryPath, headerPath: join(output, "jayess.h") };
}
