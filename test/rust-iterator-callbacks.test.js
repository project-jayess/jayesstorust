import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust iterator callback signatures require matching parameters and results", () => {
  const signatures = rustExports(`
    type Mapped<F> = std::iter::Map<std::vec::IntoIter<i16>, F>;
    pub fn rows() -> Mapped<fn(input: i16) -> (String, Option<i16>)> {}
    pub fn peek() -> std::iter::Inspect<std::vec::IntoIter<i16>, fn(&i16)> {}
    pub fn predicate() -> std::iter::TakeWhile<std::vec::IntoIter<i16>, fn(&i16) -> bool> {}
    pub fn nullable() -> std::iter::MapWhile<std::vec::IntoIter<i16>, fn(i16) -> Option<i16>> {}
    pub fn wrong_argument() -> Mapped<fn(String) -> i16> {}
    pub fn wrong_result() -> std::iter::FilterMap<std::vec::IntoIter<i16>, fn(i16) -> i16> {}
    pub fn static_predicate() -> std::iter::Filter<std::vec::IntoIter<i16>, fn(&'static i16) -> bool> {}
    pub fn unknown_callback() -> Mapped<Custom> {}
    pub fn unsafe_callback() -> Mapped<unsafe fn(i16) -> String> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["rows", "peek", "predicate", "nullable"]);
});

test("function-pointer adapters convert yielded items lazily across both compiler modes", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-iterator-callbacks/", import.meta.url);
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
