import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust collection signatures accept call-scoped text borrows", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn round_trip<'a>(values: HashSet<&'a str>) -> VecDeque<Option<&'a str>> {}
    pub fn output() -> &'static BinaryHeap<&'static str> {}
    pub fn rows(value: Vec<HashSet<&str>>) -> Box<[BTreeSet<&'static str>]> {}
    pub fn static_input(values: HashSet<&'static str>) {}
    pub fn static_rows(values: Vec<HashSet<&'static str>>) {}
    pub fn nested(values: Vec<Arc<HashSet<&str>>>) {}
    pub fn deep(values: Vec<Arc<Vec<HashSet<&str>>>>) {}
    pub fn borrowed_row(values: Vec<&HashSet<&str>>) {}
    pub fn double_option(values: LinkedList<Option<Option<&str>>>) {}
  `)), ["round_trip", "output", "rows"]);
});

for (const [source, label] of [
  ["main.js", "borrow input text and copy results"],
  ["rows.js", "borrow from optional rows and copy returned text"],
]) test(`Rust collections ${label}`, { skip: !cargoAvailable }, async (t) => {
  const project = new URL("../custom-test/rust-borrowed-collections/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", project)) };
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${source}`, project), "utf8"));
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
