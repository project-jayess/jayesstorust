import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { cargoErrorMessage } from "../src/api/cargo-error.js";
import { fixture } from "./helpers/fixture.js";

test("transpiles without Rust and shows installation guidance when compilation needs Cargo", (t) => {
  const { entry, output } = fixture(t, "function main() { return 0; }");
  const script = `import { transpileFile, compileFile } from "jayesstorust";
    const [entry, source, build] = process.argv.slice(1);
    transpileFile(entry, source);
    console.log("Rust source generated");
    try { await compileFile(entry, build); }
    catch (error) { console.error(error.message); process.exitCode = 1; }`;
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toLowerCase() !== "path"));
  env.PATH = dirname(entry);
  const run = spawnSync(process.execPath, [
    "--input-type=module", "-e", script, entry, join(output, "source"), join(output, "build"),
  ], { env, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stdout, /Rust source generated/u);
  assert.match(run.stderr, /https:\/\/rust-lang\.org\/tools\/install\//u);
});

test("distinguishes an unavailable Rust toolchain from an ordinary build failure", () => {
  const missing = "rustup could not choose a version of cargo to run because a default wasn't specified";
  assert.match(cargoErrorMessage({ stderr: "error: no default toolchain is configured" }), /Install a Rust toolchain/u);
  assert.match(cargoErrorMessage({ stderr: missing }), /Install a Rust toolchain/u);
  assert.equal(cargoErrorMessage({ stderr: "error: mismatched types" }), "Cargo build failed: error: mismatched types");
});
