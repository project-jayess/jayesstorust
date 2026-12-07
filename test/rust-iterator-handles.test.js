import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust iterator discovery requires supported items and an owned iterator", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn boxed() -> Box<dyn Iterator<Item = &'static str>> {}
    pub fn opaque() -> impl Iterator<Item = f64> + 'static {}
    pub fn fused() -> Box<dyn core::iter::FusedIterator<Item = Option<i16>> + Sync + 'static> {}
    pub fn double_ended() -> impl std::iter::DoubleEndedIterator<Item = f64> + 'static + Send {}
    pub fn nonstatic() -> impl Iterator<Item = i32> + Send {}
    pub fn unknown_bound() -> Box<dyn Iterator<Item = i32> + Custom> {}
    pub fn concrete() -> alloc::vec::IntoIter<(String, i16)> {}
    pub fn constant() -> std::array::IntoIter<i16, 3> {}
    pub fn malformed_array() -> std::array::IntoIter<i16> {}
    pub fn borrowed_items() -> std::vec::IntoIter<&str> {}
    pub fn composed() -> core::iter::Take<std::iter::Chain<std::iter::Once<i16>, std::vec::IntoIter<i16>>> {}
    pub fn mismatched() -> core::iter::Chain<std::iter::Once<i16>, std::vec::IntoIter<String>> {}
    pub fn chars() -> core::str::CharIndices<'static> {}
    pub fn cloned() -> core::iter::Cloned<std::slice::Iter<'static, String>> {}
    pub fn copied_non_copy() -> core::iter::Copied<std::slice::Iter<'static, String>> {}
    pub fn temporary(value: &str) -> std::str::Lines<'_> {}
    pub fn map() -> std::collections::hash_map::IntoIter<String, i16> {}
    pub fn keys() -> std::collections::btree_map::IntoKeys<String, Custom> {}
    pub fn values() -> std::collections::btree_map::IntoValues<Custom, i16> {}
    pub fn range() -> core::ops::Range<i32> {}
    pub fn characters() -> std::ops::RangeInclusive<char> {}
    pub fn limit() -> std::iter::Take<std::ops::RangeFrom<i16>> {}
    pub fn path_parts() -> std::path::Iter<'static> {}
    pub fn path_components() -> std::iter::Rev<std::path::Components<'static>> {}
    pub fn path_ancestors(input: &std::path::Path) -> std::path::Ancestors<'_> {}
    pub fn borrowed_component<'a>(input: &'a std::path::Path) -> Box<dyn Iterator<Item = std::path::Component<'a>>> {}
    pub fn float_range() -> std::ops::Range<f32> {}
    pub fn upper_only() -> std::ops::RangeTo<i16> {}
    pub fn range_input(value: std::ops::Range<i16>) {}
    pub fn invalid_map() -> std::collections::hash_map::IntoIter<String> {}
    pub fn borrowed(text: &str) -> impl Iterator<Item = &str> {}
    pub fn unsupported() -> Box<dyn Iterator<Item = Custom>> {}
    pub fn input(items: Box<dyn Iterator<Item = i32>>) {}
  `)), ["boxed", "opaque", "fused", "double_ended", "concrete", "constant", "composed", "chars", "cloned",
    "map", "keys", "values", "range", "characters", "limit", "path_parts", "path_components"]);
});

for (const [entryName, description] of [
  ["main.js", "remain lazy and share one cursor across aliases"],
  ["collections.js", "preserve collection traversal and item types"],
  ["ranges.js", "advance numeric and character ranges lazily"],
]) test(`native iterator handles ${description}`, { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-iterator-handles/", import.meta.url);
  const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${entryName}`, probe), "utf8"));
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
