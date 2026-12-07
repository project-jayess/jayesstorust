import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust signature discovery checks Poll payload and borrow shapes", () => {
  const signatures = rustExports(`
    use std::task::Poll as State;
    pub struct Poll<T>(T);
    pub fn ready(value: State<Option<String>>) -> core::task::Poll<()> {}
    pub fn borrowed(value: &std::task::Poll<&str>) -> &'static State<String> {}
    pub fn unknown(value: State<Custom>) {}
    pub fn static_argument(value: &'static State<String>) {}
    pub fn nested_option(value: Option<State<i16>>) {}
    pub fn borrowed_items(value: Vec<State<&str>>) {}
    pub fn custom_poll(value: Poll<i16>) {}
  `);
  assert.deepEqual(Object.keys(signatures), ["ready", "borrowed", "nested_option"]);
});

test("Rust Poll preserves pending and ready states through Cargo and source-only builds", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-poll/", import.meta.url);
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
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
