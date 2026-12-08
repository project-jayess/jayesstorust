import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust path signatures require standard path types and supported ownership", () => {
  assert.deepEqual(Object.keys(rustExports(`
    use std::path::{Path, PathBuf as OwnedPath};
    struct PathBuf;
    pub fn borrowed(path: &Path) -> &Path {}
    pub fn owned(paths: Vec<OwnedPath>) -> Option<&'static Path> {}
    pub fn local(path: PathBuf) {}
    pub fn mutable(path: &mut OwnedPath) {}
    pub fn static_input(path: &'static Path) {}
    pub fn borrowed_items(paths: Vec<&Path>) -> Vec<&'static Path> {}
    pub fn wrappers(paths: Vec<Rc<Path>>) -> Option<Arc<Path>> {}
    pub fn boxed_path(path: &Box<Path>) -> Box<Path> {}
    pub fn pinned_path(path: Pin<Box<Path>>) {}
    pub fn borrowed_buffers(paths: Vec<&OwnedPath>) {}
    pub fn map_keys(paths: HashMap<Box<Path>, i16>) -> BTreeMap<&'static Path, i16> {}
    pub fn map_borrowed_buffers(paths: HashMap<&OwnedPath, i16>) {}
    pub fn map_optional_keys(paths: HashMap<Option<&Path>, i16>) {}
    pub fn map_static_input(paths: HashMap<&'static Path, i16>) {}
    pub fn fixed(values: &mut [OwnedPath; 2]) {}
    pub fn static_fixed() -> [&'static Path; 2] {}
    pub fn nested_options(paths: Vec<Option<Option<&Path>>>) {}
    pub fn static_items(paths: Vec<&'static Path>) {}
    pub fn wrapper_items(paths: Vec<Arc<Vec<&Path>>>) {}
  `)), ["borrowed", "owned", "borrowed_items", "wrappers", "boxed_path", "pinned_path", "borrowed_buffers", "map_keys",
    "map_borrowed_buffers", "static_fixed", "nested_options", "wrapper_items"]);
});

for (const [name, description] of [
  ["main.js", "preserves spelling and validates returned text"],
  ["borrowed.js", "keeps path text borrowed through sequences and collection rows"],
  ["wrappers.js", "handles boxed, shared, and copy-on-write paths"],
  ["maps.js", "copies owned and borrowed map keys into Jayess dictionaries"],
  ["fixed-arrays.js", "preserves fixed path arrays across direct and sequence returns"],
  ["iterators.js", "copies static path iterator items on demand"],
]) test(`Rust path interop ${description}`, { skip: !cargoAvailable }, async (t) => {
  const project = new URL("../custom-test/rust-path-interop/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", project)) };
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${name}`, project), "utf8"));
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
