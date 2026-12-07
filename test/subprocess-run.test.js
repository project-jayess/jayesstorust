import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("checks subprocess argument arrays and options during transpilation", () => {
  const source = (call) => `import { runSync } from "jayess:subprocess"; function main() { ${call}; return 0; }`;
  assert.throws(() => transpile(source('runSync("tool", [42])')), /array of strings/u);
  assert.throws(() => transpile(source('runSync("tool", [], { timeoutMillis: "42" })')), /Invalid subprocess option/u);
});

test("checks the fields required by subprocess result helpers", () => {
  const source = (call) => `import { ok, requireSuccess } from "jayess:subprocess"; function main() { ${call}; return 0; }`;
  assert.throws(() => transpile(source('ok({ exitCode: "0", killed: false })')), /numeric or null exitCode/u);
  assert.throws(() => transpile(source("requireSuccess({ exitCode: 0, killed: false })")), /string stderr/u);
});

test("runs a child and checks its completion result", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/subprocess-run/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});
