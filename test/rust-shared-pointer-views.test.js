import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("discovers shared pointers with supported borrowed contents", () => {
  const signatures = rustExports(`
    pub fn borrow(text: &str) -> Rc<&str> {}
    pub fn read<'a>(text: &'a str) -> &'a Arc<&'a str> {}
    pub fn accept(value: Rc<&str>) {}
    pub fn unknown(text: &str) -> Arc<(&str, Unknown)> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["borrow", "read", "accept"]);
});

test("copies referenced values while shared Rust pointers are alive", async (t) => {
  const probe = new URL("../custom-test/rust-shared-pointers/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/views.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native copies survive the Rust call and retain independent buffers", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    assert.equal(readFileSync(built.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
