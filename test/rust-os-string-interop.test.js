import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust OS string discovery preserves ownership restrictions", () => {
  assert.deepEqual(Object.keys(rustExports(`
    use std::ffi::{OsStr, OsString as Owned};
    struct OsString;
    pub fn owned(input: Vec<Owned>) -> [Owned; 2] {}
    pub fn borrowed(input: &[Option<&OsStr>]) -> &'static OsStr {}
    pub fn boxed(input: &Box<OsStr>) -> Box<OsStr> {}
    pub fn cow(input: Cow<'static, OsStr>) -> Vec<Rc<OsStr>> {}
    pub fn pinned(input: Pin<Box<OsStr>>) {}
    pub fn local(input: OsString) {}
    pub fn unsized_value(input: OsStr) {}
    pub fn mutable(input: &mut Owned) {}
    pub fn static_input(input: &'static OsStr) {}
  `)), ["owned", "borrowed", "boxed", "cow", "pinned"]);
});

for (const [name, description] of [
  ["os-strings.js", "preserve text across owned and borrowed conversions"],
  ["os-wrappers.js", "support boxed, copy-on-write, and shared values"],
]) test(`Rust OS strings ${description}`, { skip: !cargoAvailable }, async (t) => {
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
