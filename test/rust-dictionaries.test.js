import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust dictionary discovery requires supported keys and values", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn owned(value: std::collections::HashMap<String, Option<i16>>) {}
    pub fn shared() -> &'static BTreeMap<String, Vec<u8>> {}
    pub fn boxed(value: BTreeMap<Box<str>, i16>) -> HashMap<std::rc::Rc<str>, i16> {}
    pub fn borrowed_key(value: BTreeMap<&str, i16>) {}
    pub fn borrowed_pointer_key(value: BTreeMap<&std::sync::Arc<str>, i16>) {}
    pub fn numeric_keys(value: BTreeMap<i16, String>) {}
    pub fn references(value: HashMap<String, &i16>) {}
    pub fn custom_hasher(value: HashMap<String, i16, CustomHasher>) {}
  `)), ["owned", "shared", "boxed", "borrowed_key"]);
});

test("Rust maps copy string-keyed values and retain nested checks", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-dictionaries/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("Rust map record adapters diagnose mismatched nested fields before emitting output", (t) => {
  const probe = new URL("../custom-test/rust-dictionaries/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, `
    import { rows } from "rust:dictionary-probe";
    function main() { rows([{ score: "wrong" }]); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, options), /Arguments to 'rows' require/u);
  assert.equal(existsSync(output), false);
});
