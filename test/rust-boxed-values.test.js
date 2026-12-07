import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Box signatures retain the supported inner type restrictions", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn scalar(value: Box<f64>) {}
    pub fn unsupported_slice(value: Box<[Custom]>) {}
    pub fn static_input(value: Box<&'static str>) {}
    pub fn nested_presence(value: Option<Box<Option<f64>>>) {}
    pub fn borrowed_slice(value: &Box<[i16]>) -> &Box<[i16]> {}
    pub fn static_box() -> &'static alloc::boxed::Box<str> {}
    pub fn static_box_input(value: &'static Box<str>) {}
    pub fn borrowed_iterator() -> &'static Box<dyn Iterator<Item = i16>> {}
  `)), ["scalar", "nested_presence", "borrowed_slice", "static_box"]);
});

test("Rust boxes preserve inner values across native calls", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-boxed-values/", import.meta.url);
  const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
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
