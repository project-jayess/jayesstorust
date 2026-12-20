import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { prepareOptionsProbe, run } from "../custom-test/standalone-project-options/probe.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("standalone overrides preserve source paths, Cargo settings, and artifact names", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { driver, entry, options } = await prepareOptionsProbe(work);
  const emptyPath = join(work, "empty-path");
  mkdirSync(emptyPath);
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const sourceOnly = join(work, "rust-only");
  const config = JSON.stringify(options);
  const rust = run(driver, [entry, sourceOnly, "", config], 0, { ...process.env, [pathKey]: emptyPath });
  const native = run(driver, [entry, "", output, config]);
  const extension = process.platform === "win32" ? ".exe" : "";
  assert.equal(basename(native), "jayess_program" + extension);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.deepEqual(readFileSync(rust), readFileSync(join(output, "src", "main.rs")));
  assert.deepEqual(readFileSync(join(sourceOnly, "Cargo.toml")), readFileSync(join(output, "Cargo.toml")));
  assert.equal(run(native, [], 42), "42");

  const lexError = write("bad.js", "function main() { @ }");
  const rejected = join(work, "rejected");
  for (const args of [[lexError, rejected, ""], [lexError, "", rejected]]) {
    assert.match(run(driver, [...args, config], 1), /^caller-source\.jay:1:\d+:/u);
    assert.match(run(driver, [...args, JSON.stringify({ packageJson: options.packageJson })], 1), /^manifest-source\.jay:1:\d+:/u);
    assert.equal(existsSync(rejected), false);
  }
  const source = "function main() { return unknown; }";
  assert.match(run(driver, ["", source, "", JSON.stringify({ filename: "memory-source.jay" })], 1), /^memory-source\.jay:1:\d+:/u);
  const valid = "function main() { return 42; }";
  assert.equal(run(driver, ["", valid, "", "{}"]), run(driver, ["", valid, "", JSON.stringify({ filename: "memory-source.jay" })]));
});
