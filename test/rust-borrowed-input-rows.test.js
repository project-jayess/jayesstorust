import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("borrowed input rows require call-scoped shared views and supported fields", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub struct Custom;
    pub fn shared(rows: &[Option<(&str, [&i16; 2])>]) {}
    pub fn static_input(rows: Vec<(&'static str, i16)>) {}
    pub fn mutable_input(rows: Vec<(&mut [u8], i16)>) {}
    pub fn unknown_field(rows: Vec<(&str, Custom)>) {}
    pub fn nested_borrowed_slices(rows: Vec<&[(&str, i16)]>) {}
    pub fn borrowed_reference_array(rows: Vec<&[&str; 2]>) {}
  `)), ["shared"]);
});

test("Rust sequence arguments keep borrowed fields alive through result copying", async (t) => {
  const probe = new URL("../custom-test/rust-borrowed-input-rows/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native arguments borrow backing rows and move owned fields", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
