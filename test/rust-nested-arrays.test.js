import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust nested array signatures enforce dimension and expansion limits", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn small(matrix: [[f64; 7]; 32]) {}
    pub fn expanded(matrix: [[f64; 8]; 32]) {}
    pub fn wide(matrix: [[f64; 33]; 1]) {}
    pub fn unsupported(matrix: [[Custom; 0]; 0]) {}
  `)), ["small"]);
});

test("nested Rust arrays preserve shape and copy borrowed rows", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-nested-arrays/", import.meta.url);
  const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, { cargoManifest });
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, { cargoManifest });
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
