import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("shared Rust options respect lifetime and payload restrictions", () => {
  const signatures = rustExports(`
    use core::option::Option as Maybe;
    pub fn relay<'a>(input: &'a Maybe<String>) -> &'a Option<String> {}
    pub fn cached() -> &'static Maybe<Option<i16>> {}
    pub fn static_input(value: &'static Maybe<String>) {}
    pub fn mutable(value: &mut Option<i16>) {}
    pub fn unsupported(value: &Maybe<Custom>) {}
    pub fn iterator() -> &'static Option<Box<dyn Iterator<Item = i16>>> {}
    pub fn stored_borrows(value: Vec<&Option<i16>>) {}
  `);
  assert.deepEqual(signatures, {
    relay: { parameters: ["&Option<String>"], result: "&Option<String>" },
    cached: { parameters: [], result: "&'static Option<Option<i16>>" },
    stored_borrows: { parameters: ["Vec<&Option<i16>>"], result: "()" },
  });
});

test("shared Rust options borrow input storage and copy out presence and payloads", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-borrowed-options/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
