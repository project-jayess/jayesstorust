import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("flattening adapters resolve their row type and validate the sources they retain", () => {
  const signatures = rustExports(`
    pub fn optional() -> std::iter::Flatten<std::vec::IntoIter<Option<Option<i16>>>> {}
    pub fn boxed_rows() -> std::iter::Flatten<Box<dyn Iterator<Item = Box<dyn Iterator<Item = i16>>>>> {}
    pub fn borrowed() -> std::iter::Flatten<std::vec::IntoIter<&'static [[i16; 2]]>> {}
    pub fn static_input() -> std::iter::FlatMap<std::vec::IntoIter<&'static str>, Option<String>, fn(&str) -> Option<String>> {}
    pub fn non_iterable() -> std::iter::Flatten<std::vec::IntoIter<String>> {}
    pub fn wrong_row() -> std::iter::FlatMap<std::vec::IntoIter<i16>, Vec<i16>, fn(i16) -> Option<i16>> {}
    pub fn wrong_input() -> std::iter::FlatMap<std::vec::IntoIter<i16>, Vec<i16>, fn(String) -> Vec<i16>> {}
    pub fn borrowed_source<'a>(value: &'a str) ->
      std::iter::FlatMap<std::vec::IntoIter<&'a str>, Vec<String>, fn(&str) -> Vec<String>> {}
    pub fn borrowed_row<'a>(value: &'a str) -> std::iter::Flatten<std::vec::IntoIter<Vec<&'a str>>> {}
    pub fn hidden_source<'a>(value: &'a str) -> std::iter::Map<
      std::collections::btree_map::IntoKeys<i16, &'a str>, fn(i16) -> String> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["optional", "boxed_rows", "borrowed", "static_input"]);
});

test("flattened Rust iterators advance lazily through both compiler modes", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-flatten-iterators/", import.meta.url);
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
