import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("dynamic indexing, equality and pattern defaults share nullable lowering", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/dynamic-index/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const build = await compileFile(entry, output);
  assert.equal(readFileSync(build.entryPath, "utf8"), transpile(source));
  const run = spawnSync(build.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.status, 42);
});

test("nullish fallbacks remain lazy and can default a nullable parameter", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    var calls = 0;
    function fallback() { calls = calls + 1; return 19; }
    function choose(value = fallback()) { return value; }
    function main() {
      const array = [21];
      const index = 0;
      const absent = -1;
      const first = choose(array[index]);
      const second = choose(array[absent]);
      const kept = 0 ?? fallback();
      return first + second + calls + kept + 1;
    }
  `);
  const build = await compileFile(entry, output);
  const run = spawnSync(build.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("computed keys work in indexed reads and destructuring", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/computed-keys/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const build = await compileFile(entry, output);
  assert.equal(readFileSync(build.entryPath, "utf8"), transpile(source));
  const run = spawnSync(build.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.status, 42);
});
