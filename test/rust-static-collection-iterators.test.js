import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("collection iterator discovery requires a static borrow and supported items", () => {
  const signatures = rustExports(`
    pub fn rows() -> std::collections::btree_map::Iter<'static, &'static str, Option<i64>> {}
    pub fn keys() -> std::collections::hash_map::Keys<'static, String, Custom> {}
    pub fn values() -> std::collections::btree_map::Values<'static, Custom, i16> {}
    pub fn set() -> std::collections::btree_set::Iter<'static, bool> {}
    pub fn deque() -> std::iter::Cloned<std::collections::vec_deque::Iter<'static, String>> {}
    pub fn temporary<'a>(input: &'a std::collections::BTreeMap<String, i16>) -> std::collections::btree_map::Iter<'a, String, i16> {}
    pub fn mutable() -> std::collections::btree_map::IterMut<'static, String, i16> {}
    pub fn unsupported() -> std::collections::btree_map::Iter<'static, String, Custom> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["rows", "keys", "values", "set", "deque"]);
});

test("static collection iterators convert items lazily and share their cursor", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-static-collection-iterators/", import.meta.url);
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
