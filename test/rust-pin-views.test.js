import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("pin discovery accepts supported views and preserves lifetime checks", () => {
  assert.deepEqual(Object.keys(rustExports(`
    use std::{ffi::CStr, path::Path, pin::Pin};
    pub fn borrowed<'a>(input: Pin<&'a (String, i16)>) -> Pin<&'a str> {}
    pub fn mutable(input: Pin<&mut [u8; 2]>) -> Pin<&mut [u8; 2]> {}
    pub fn boxed(input: Pin<Box<Path>>) -> Pin<Box<[i16]>> {}
    pub fn shared(input: Option<&Pin<Arc<CStr>>>) {}
    pub fn static_result() -> Pin<&'static str> {}
    pub fn static_input(input: Pin<&'static str>) {}
    pub fn requires_static<'a: 'static>(input: Pin<&'a [i16]>) {}
    pub fn mutable_scalar(input: Pin<&mut i16>) {}
    pub fn retained_views(input: Vec<Pin<&i16>>) {}
  `)), ["borrowed", "mutable", "boxed", "shared", "static_result"]);
});

test("native pin conversions preserve copy and borrow behavior", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-pin/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/views.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
