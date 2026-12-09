import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-result-parameters/", import.meta.url);
const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };

test("Rust Result parameters require supported payloads and borrows", () => {
  const signatures = rustExports(`
    use core::result::Result as Outcome;
    pub type Reading = Outcome<i16, String>;
    pub fn aliased(values: Vec<Reading>) -> i16 {}
    pub fn qualified(value: &::core::result::Result<&str, bool>) {}
    pub fn custom_payload(value: Result<Custom, String>) {}
    pub fn long_borrow(value: &'static Result<i16, String>) {}
    pub fn borrowed_items(value: Vec<Result<&str, String>>) {}
    pub fn standard_error(value: std::io::Result<i16>) {}
    pub fn borrowed_map(value: std::collections::BTreeMap<String, Result<&str, String>>) {}
    pub fn invalid_error() -> std::collections::BTreeMap<String, Result<i16, bool>> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["aliased", "qualified"]);
});

test("Rust Result parameters require both variant fields at transpile time", (t) => {
  const { entry, output } = fixture(t, `
    import { score } from "rust:result-probe";
    function main() { return score({ ok: [42] }); }
  `);
  assert.throws(() => transpileFile(entry, output, options), /Arguments to 'score' require object with fields/u);
  assert.equal(existsSync(output), false);
});

test("Rust Result argument records work in source-only and native builds", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const transpiled = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const generated = readFileSync(transpiled.entryPath, "utf8");
  assert.match(generated, /::core::result::Result::Ok/u);

  await t.test("the executable validates and converts Result arguments", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), generated);
    assert.deepEqual(readFileSync(transpiled.manifestPath), readFileSync(compiled.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
