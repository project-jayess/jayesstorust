import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("discovers a Cargo dependency alias and infers its public numeric signature", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const entry = write("app/main.js", 'import { multiply } from "rust:math"; function main() { return multiply(6, 7); }');
  write("cargo/Cargo.toml", '[dependencies]\nmath = { package = "local-math", path = "../local" }\n');
  write("local/Cargo.toml", '[package]\nname = "local-math"\nversion = "0.1.0"\nedition = "2021"\n[lib]\npath = "math.rs"\n');
  write("local/math.rs", "pub fn multiply(a: f64, b: f64) -> f64 { a * b }");
  const options = { packageJson: write("settings/package.json", '{"jayess":{"cargoManifest":"../cargo/Cargo.toml"}}') };
  const source = transpileFile(entry, join(output, "source"), options);
  const build = await compileFile(entry, join(output, "native"), options);
  assert.equal(readFileSync(source.manifestPath, "utf8"), readFileSync(build.manifestPath, "utf8"));
  assert.equal(spawnSync(build.executablePath).status, 42);
});

test("reports unsupported signatures discovered from the nearest Cargo manifest", (t) => {
  const { entry, output, write } = fixture(t, 'import { sample } from "rust:math"; function main() { return sample(); }');
  write("Cargo.toml", '[dependencies]\nmath = { path = "math" }\n');
  write("math/Cargo.toml", '[package]\nname = "math"\nversion = "0.1.0"\n');
  write("math/src/lib.rs", '/* pub fn sample() -> f64 { 42.0 } */\npub struct Custom;\npub fn sample() -> Custom { Custom }');
  assert.throws(() => transpileFile(entry, output), /sample/u);
});

test("uses downloaded registry source and the version selected in Cargo.lock", (t) => {
  const { entry, output, write } = fixture(t, 'import { sample } from "rust:sample"; function main() { return sample(); }');
  write("Cargo.toml", '[dependencies]\nsample = "1"\n');
  write("Cargo.lock", '[[package]]\nname = "sample"\nversion = "1.2.3"\nsource = "registry+https://github.com/rust-lang/crates.io-index"\n');
  const cached = "cache/registry/src/index.crates.io-test/sample-1.2.3";
  write(`${cached}/Cargo.toml`, '[package]\nname = "sample"\nversion = "1.2.3"\n');
  write(`${cached}/src/lib.rs`, "pub fn sample() -> f64 { 42.0 }");
  const program = `import { transpileFile } from "jayesstorust"; transpileFile(process.argv[1], process.argv[2]);`;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", program, entry, output], {
    env: { ...process.env, CARGO_HOME: join(output, "..", "cache") }, encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(readFileSync(join(output, "Cargo.toml"), "utf8"), /version = "=1\.2\.3"/u);
});
