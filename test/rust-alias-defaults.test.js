import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust alias defaults expand previous parameters and preserve required arguments", () => {
  assert.deepEqual(rustExports(`
    const BASE: usize = 2;
    type Row<T = bool, const N: usize = { BASE + 1 }> = [T; N];
    type Pair<T, U = Option<T>> = (T, U);
    type Cycle<T = Cycle> = T;
    pub fn inferred(value: Pair<i16>) {}
    pub fn partial(value: Row<i16>) {}
    pub fn missing(value: Pair) {}
    pub fn cyclic(value: Cycle) {}
  `), {
    inferred: { parameters: ["(i16,Option<i16>)"], result: "()" },
    partial: { parameters: ["[i16; 3]"], result: "()" },
  });
});

test("Rust alias defaults resolve in the declaring module in both compiler modes", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-alias-defaults/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
