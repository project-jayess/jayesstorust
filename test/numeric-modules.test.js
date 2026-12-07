import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("numeric modules emit standalone Rust and run natively", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/numeric-modules/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  assert.doesNotMatch(readFileSync(compiled.manifestPath, "utf8"), /\[dependencies\]/u);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/u), ["3", "-1", "2", "42"]);
});

test("numeric modules diagnose wrong arity and types", () => {
  assert.throws(() => transpile('import { min } from "jayess:math"; min();'), /expects at least 1 argument/u);
  assert.throws(() => transpile('import { max } from "jayess:math"; max(1, "2");'), /require number values/u);
  assert.throws(() => transpile('import { parseInt } from "jayess:number"; parseInt(42);'), /require string values/u);
});
