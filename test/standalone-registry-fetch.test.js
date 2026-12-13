import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { stageRegistryProbe } from "../custom-test/registry-source/stage.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("only standalone native builds resolve uncached Cargo library sources", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const { entry, cargoHome, installed } = stageRegistryProbe(work);
  const env = { ...process.env, CARGO_HOME: cargoHome };
  const pathKey = Object.keys(env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const emptyPath = join(work, "empty-path");
  mkdirSync(emptyPath);
  const noCargo = { ...env, [pathKey]: emptyPath };

  const vendor = join(work, "vendor");
  const newer = join(vendor, "jayess-registry-probe-math-1.1.0");
  cpSync(join(vendor, "jayess-registry-probe-math-1.0.0"), newer, { recursive: true });
  const manifest = join(newer, "Cargo.toml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replace("1.0.0", "1.1.0"));

  const source = join(work, "source-only");
  assert.match(runStandalone(compiler, [entry, source], 1, noCargo), /needs an exact version/u);
  assert.equal(existsSync(source), false);
  assert.match(runStandalone(compiler, [entry, "", output], 1, noCargo), /Native compilation needs Rust/u);
  assert.deepEqual(readdirSync(output), []);

  const preserved = write("nonempty/keep.txt", "existing");
  assert.match(runStandalone(compiler, [entry, "", dirname(preserved)], 1, env), /output directory must be empty/u);
  assert.deepEqual(readdirSync(dirname(preserved)), ["keep.txt"]);
  assert.equal(readFileSync(preserved, "utf8"), "existing");

  const program = runStandalone(compiler, [entry, "", output], 0, env);
  assert.equal(runStandalone(program, [], 42), "42");
  assert.match(readFileSync(join(output, "Cargo.toml"), "utf8"), /version = "=1\.1\.0"/u);
  assert.equal(existsSync(join(installed, "Cargo.lock")), false);
  assert.equal(readdirSync(output).some((name) => name.startsWith(".cargo-source-")), false);

  const lock = join(installed, "Cargo.lock");
  const contents = `version = 4
[[package]]
name = "jayess-registry-probe-math"
version = "1.0.0"
source = "registry+https://github.com/rust-lang/crates.io-index"
`;
  writeFileSync(lock, contents);
  assert.match(runStandalone(compiler, [entry, source], 1, noCargo), /is not cached/u);
  const locked = join(work, "locked");
  const lockedProgram = runStandalone(compiler, [entry, "", locked], 0, env);
  assert.equal(runStandalone(lockedProgram, [], 42), "42");
  assert.match(readFileSync(join(locked, "Cargo.toml"), "utf8"), /version = "=1\.0\.0"/u);
  assert.equal(readFileSync(lock, "utf8"), contents);
});
