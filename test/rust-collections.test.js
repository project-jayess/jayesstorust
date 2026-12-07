import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust heap discovery requires supported ordered elements", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn priorities(value: &BinaryHeap<Option<i16>>) -> &BinaryHeap<Option<i16>> { value }
    pub fn floats(value: BinaryHeap<f64>) {}
    pub fn references(value: BinaryHeap<&i16>) {}
    pub fn nested(value: BinaryHeap<Reverse<Box<i16>>>) {}
    pub fn nested_float(value: BinaryHeap<Reverse<Vec<f32>>>) {}
  `)), ["priorities", "nested"]);
});

test("Rust collections preserve duplicates and return sequence or priority order", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-collections/", import.meta.url);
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
