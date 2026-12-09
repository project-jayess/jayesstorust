import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-map-rows/", import.meta.url);
const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };

test("Rust map rows require supported ordered keys and entry lifetimes", () => {
  const signatures = rustExports(`
    use std::collections::{BTreeMap, HashMap};
    pub fn numbers(data: Vec<BTreeMap<i16, String>>) -> Vec<HashMap<bool, i16>> {}
    pub fn float_key(data: BTreeMap<f32, String>) {}
    pub fn custom_key() -> HashMap<Custom, bool> {}
    pub fn static_value(data: HashMap<i16, &'static str>) {}
  `);
  assert.deepEqual(Object.keys(signatures), ["numbers"]);
});

test("Rust maps round-trip typed keys as ordered pairs", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native executable keeps key types, updates duplicates, and copies borrows", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
