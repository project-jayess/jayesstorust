import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust once-cell discovery rejects borrowed contents and static inputs", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn owned(value: std::sync::OnceLock<Option<String>>) {}
    pub fn borrowed(value: &core::cell::OnceCell<Vec<u8>>) {}
    pub fn nested_reference(value: OnceCell<&str>) {}
    pub fn static_input(value: &'static OnceLock<String>) {}
  `)), ["owned", "borrowed"]);
});

test("Rust once cells distinguish uninitialized values from contained nulls", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-once-cells/", import.meta.url);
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
