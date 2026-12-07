import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust option discovery checks each layer of the payload shape", () => {
  const signatures = rustExports(`
    pub fn unit(value: Option<()>) -> Option<()> {}
    pub fn nested(value: Option<Option<Option<bool>>>) -> Vec<Option<Option<bool>>> {}
    pub fn array(value: [Option<()>; 2]) -> [Option<()>; 2] {}
    pub fn unsupported(value: Option<Option<Custom>>) {}
  `);
  assert.deepEqual(Object.keys(signatures), ["unit", "nested", "array"]);
});

test("Rust option conversions preserve each presence state in native calls", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-option-presence/", import.meta.url);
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
