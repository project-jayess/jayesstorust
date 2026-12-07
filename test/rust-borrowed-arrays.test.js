import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("fixed-array inputs allow shared call-scoped borrows", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn shared(input: &[f64; 2]) {}
    pub fn exclusive(input: &mut [f64; 2]) {}
    pub fn permanent(input: &'static [f64; 0]) {}
  `)), ["shared"]);
});

test("borrowed Rust fixed arrays survive temporary argument storage", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-borrowed-arrays/", import.meta.url);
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
