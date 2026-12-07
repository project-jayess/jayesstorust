import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("payload enum signatures resolve standard aliases and check payload ownership", () => {
  const signatures = rustExports(`
    use std::ops::ControlFlow as Flow;
    pub struct ControlFlow<T>(T);
    pub fn state(value: Option<Flow<i16>>) -> core::ops::ControlFlow<()> {}
    pub fn bound(value: &std::ops::Bound<i16>) -> Option<std::ops::Bound<String>> {}
    pub fn custom(value: ControlFlow<i16>) {}
    pub fn unsupported(value: Flow<Custom>) {}
    pub fn long_borrow(value: &'static Flow<String>) {}
    pub fn borrowed_items(value: Vec<Flow<&str>>) {}
    pub fn nested_borrowed_items(value: Vec<Flow<std::cell::RefCell<&str>>>) {}
  `);
  assert.deepEqual(Object.keys(signatures), ["state", "bound"]);
});

test("payload enum arguments diagnose missing fields during transpilation", (t) => {
  const probe = new URL("../custom-test/rust-payload-enums/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, `
    import { echo_flow } from "rust:enum-probe";
    function main() { echo_flow({ breakValue: [1] }); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, options), /Arguments to 'echo_flow' require object with fields/u);
  assert.equal(existsSync(output), false);
});

test("payload enums preserve variants, option presence, and borrowed values", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-payload-enums/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(compiled.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
