import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("borrowed map keys follow call lifetimes and keep existing value restrictions", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn temporary<'a>(value: HashMap<&'a str, i16>) -> BTreeMap<&'a str, i16> { loop {} }
    pub fn shared() -> &'static HashMap<&'static str, i16> { loop {} }
    pub fn static_input(value: HashMap<&'static str, i16>) {}
    pub fn rows_input(value: Vec<HashMap<&str, i16>>) {}
    pub fn nested_input(value: Vec<Vec<HashMap<&str, i16>>>) {}
    pub fn borrowed_value(value: HashMap<&str, &i16>) {}
  `)), ["temporary", "shared", "rows_input"]);
});

test("borrowed Rust map keys survive the call and return as owned Jayess strings", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-borrowed-map-keys/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
