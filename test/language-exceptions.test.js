import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("catches and rethrows messages and handles worker exceptions with both joins", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/language-exceptions/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("diagnoses non-string and newline-separated throws", () => {
  assert.throws(() => transpile("function main() { throw 42; return 0; }"), /Throw expressions require string/u);
  assert.throws(() => transpile('function main() { throw\n"bad"; return 0; }'), /same line as 'throw'/u);
});

test("prints an uncaught Jayess exception and exits unsuccessfully", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    import { join, spawn } from "jayess:thread";
    function fail() { throw "broken"; }
    function main() { join(spawn(fail, [])); return 0; }
  `);
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 1);
  assert.equal(run.stderr.trim(), "Uncaught Jayess exception: broken");
});

test("keeps native worker panics outside Jayess catch handling", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    import { join, sleep, spawn } from "jayess:thread";
    function fail() { sleep(-1); }
    function main() {
      try { join(spawn(fail, [])); } catch (message) { return 42; }
      return 0;
    }
  `);
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.notEqual(run.status, 0);
  assert.notEqual(run.status, 42);
  assert.match(run.stderr, /Jayess worker panicked/u);
});
