import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("pointer rows only construct supported call-scoped views", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub struct Unknown;
    pub fn borrowed(input: &Arc<(&str, &[u8])>) {}
    pub fn boxed(input: Vec<Option<Box<(&str, i16)>>>) {}
    pub fn pinned(input: Vec<Pin<Rc<[&str; 2]>>>) {}
    pub fn shared_slice(input: Vec<Arc<[&str]>>) {}
    pub fn static_input(input: Rc<&'static str>) {}
    pub fn mutable_input(input: Arc<&mut [u8]>) {}
    pub fn mutable_row(input: Vec<Pin<Box<&mut [u8]>>>) {}
    pub fn unknown_field(input: Vec<Rc<(&str, Unknown)>>) {}
  `)), ["borrowed", "boxed", "pinned", "shared_slice"]);
});

test("Rust pointers borrow row storage through the call and returned copies outlive it", async (t) => {
  const probe = new URL("../custom-test/rust-borrowed-pointer-rows/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native rows preserve contents and copy independence", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
