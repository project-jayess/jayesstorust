import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust guard discovery accepts supported returns and rejects opaque guards as arguments", () => {
  const signatures = rustExports(`
    use core::cell::Ref as CellBorrow;
    use std::sync::{MutexGuard, LockResult};
    pub struct Ref<'a, T>(&'a T);
    pub fn view<'a>(source: &'a std::cell::RefCell<String>) -> CellBorrow<'a, str> {}
    pub fn pair() -> Option<(CellBorrow<'static, [i16]>, bool)> {}
    pub fn lock() -> LockResult<MutexGuard<'static, i16>> {}
    pub fn unsupported_input(value: CellBorrow<'_, String>) {}
    pub fn custom_type() -> Ref<'static, String> {}
    pub fn unknown_payload() -> CellBorrow<'static, Custom> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["view", "pair", "lock"]);
});

test("native Rust guards release their borrows after Jayess copies the data", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-borrow-guards/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(compiled.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
