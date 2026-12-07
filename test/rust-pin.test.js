import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("pinned signatures require an owned standard pointer and supported pointee", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn owned(value: Pin<Box<(String, i16)>>) -> Pin<Rc<(String, i16)>> {}
    pub fn shared(value: &core::pin::Pin<Arc<Vec<u8>>>) {}
    pub fn unsupported(value: Pin<Box<str>>) {}
    pub fn reference(value: Pin<&mut i16>) {}
  `)), ["owned", "shared"]);
});

test("pinned Rust pointers copy contents without moving the pointee", async (t) => {
  const probe = new URL("../custom-test/rust-pin/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  await t.test("native Pin conversions", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
