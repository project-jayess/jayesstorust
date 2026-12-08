import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("recognizes owned aggregate elements in Rust sequences", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn owned(input: Vec<(String, Option<i16>)>) {}
    pub fn boxed(input: Box<[Option<[i16; 2]>]>) {}
    pub fn bytes(input: Vec<(String, [u8; 2])>) -> &[Option<[u8; 2]>] {}
    pub fn borrowed_bytes(input: Vec<&[u8; 2]>) {}
    pub fn borrowed_row(input: Vec<(&str, i16)>) {}
  `)), ["owned", "boxed", "bytes", "borrowed_bytes", "borrowed_row"]);
});

test("transpiles and runs vectors, borrowed slices, and boxed slices of aggregates", async (t) => {
  const probe = new URL("../custom-test/rust-aggregate-sequences/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  await t.test("native aggregate sequence ownership and nullable elements", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
