import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("shared-pointer signatures keep ownership requirements on their contents", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn owned(value: Rc<(String, f64)>) {}
    pub fn qualified(value: std::sync::Arc<[u8]>) {}
    pub fn borrowed_contents(value: Rc<&str>) {}
    pub fn unrecognized(value: Arc<Custom>) {}
    pub fn sequence(value: Vec<Rc<str>>) -> Vec<Box<String>> {}
    pub fn nested_presence(value: Vec<Option<Rc<Option<i16>>>>) {}
    pub fn borrowed(value: &alloc::rc::Rc<String>) -> &Rc<String> {}
    pub fn static_argument(value: &'static Arc<str>) {}
  `)), ["owned", "qualified", "borrowed_contents", "sequence", "nested_presence", "borrowed"]);
});

test("shared Rust pointers transpile and copy into independent Jayess values", async (t) => {
  const probe = new URL("../custom-test/rust-shared-pointers/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  await t.test("native Rc and Arc conversions", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
