import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/date/src/main.js", import.meta.url), "utf8");

test("date project transpilation declares Chrono without building", (t) => {
  assert.throws(() => transpile(source), /Cargo dependency 'chrono' requires transpileFile/u);
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  assert.match(readFileSync(project.manifestPath, "utf8"), /jayess_chrono.*chrono.*0\.4\.42/u);
  assert.equal(existsSync(join(output, "target")), false);
});

for (const [probe, description] of [
  ["date", "handle UTC components, leap days, and pre-epoch arithmetic"],
  ["collections-date", "retain their identity as map keys, map values, and set members"],
]) test(`native dates ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = transpileFile(entry, join(dirname(output), "source-only"));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(sourceOnly.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
