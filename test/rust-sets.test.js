import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust set discovery requires supported ordered elements", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn ordered(value: std::collections::BTreeSet<Option<i16>>) {}
    pub fn hashed() -> &'static HashSet<(String, bool)> {}
    pub fn float(value: HashSet<f64>) {}
    pub fn custom_hasher(value: HashSet<i16, CustomHasher>) {}
    pub fn references(value: BTreeSet<&i16>) {}
    pub fn pointers(value: HashSet<Arc<[u8]>>) -> BTreeSet<Rc<str>> {}
    pub fn float_pointer(value: HashSet<Arc<f64>>) {}
  `)), ["ordered", "hashed", "pointers"]);
});

for (const [entryName, description] of [
  ["main.js", "return deterministic copied sequences"],
  ["shared.js", "compare shared pointers by content and copy results"],
]) test(`Rust sets ${description}`, { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-sets/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${entryName}`, probe), "utf8"));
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
