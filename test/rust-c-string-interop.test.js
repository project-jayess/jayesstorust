import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust C strings require supported ownership and do not accept raw pointers", () => {
  assert.deepEqual(Object.keys(rustExports(`
    use std::ffi::{CStr, CString as Owned};
    pub fn borrowed(input: Option<&CStr>) -> Option<&CStr> {}
    pub fn owned(input: Vec<Owned>) -> [Owned; 2] {}
    pub fn boxed(input: Box<CStr>) -> Arc<CStr> {}
    pub fn raw(input: *const i8) {}
    pub fn temporary_items(input: Vec<&CStr>) {}
    pub fn nested_items(input: Vec<Vec<&CStr>>) {}
    pub fn optional_items(input: Option<&[Option<&CStr>]>) {}
    pub fn set(input: &HashSet<&CStr>) -> BinaryHeap<&'static CStr> {}
    pub fn map(input: BTreeMap<&CStr, Option<&Owned>>) -> HashMap<&'static CStr, &'static Owned> {}
    pub fn static_set(input: HashSet<&'static CStr>) {}
    pub fn nested_option(input: VecDeque<Option<Option<&CStr>>>) {}
    pub fn static_input(input: &'static CStr) {}
  `)), ["borrowed", "owned", "boxed", "temporary_items", "nested_items", "optional_items", "set", "map"]);
});

for (const [name, description] of [
  ["main.js", "round-trip and enforce NUL and UTF-8 rules"],
  ["borrowed.js", "retain backing storage for borrowed sequence items"],
  ["collections.js", "retain backing storage for ordered sets and deque rows"],
  ["maps.js", "retain backing storage for borrowed map entries"],
]) test(`Rust C strings ${description}`, { skip: !cargoAvailable }, async (t) => {
  const project = new URL("../custom-test/rust-c-string-interop/", import.meta.url);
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
