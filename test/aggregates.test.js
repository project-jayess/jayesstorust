import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("rejects unsupported aggregate writes and dynamic indices before code generation", () => {
  for (const [body, diagnostic] of [
    ["const a = [1]; a[1] = 2; return 0;", /beyond the fixed array length/u],
    ["const a = [1, true]; const i = 0; a[i] = 'bad'; return 0;", /Assignments to this field require/u],
    ["const a = []; const i = 0; a[i] = 2; return 0;", /no existing slot/u],
    ["const a = [1]; a[0] = true; return 0;", /Assignments to this field require number/u],
    ["const a = { update: function() { return 1; } }; a.update = function() { return 0; }; return 0;",
      /may create an ownership cycle/u],
    ["const [a, a] = [1, 2]; return a;", /Duplicate binding 'a'/u],
    ["const { a } = [1]; return a;", /An object pattern requires an object value/u],
  ]) assert.throws(() => transpile(`function main() { ${body} }`), diagnostic);
});

test("evaluates nested declaration patterns once in source-only and compiled modes", { skip: !cargoAvailable }, async (t) => {
  const code = readFileSync(new URL("../custom-test/destructuring/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, code);
  const result = await compileFile(entry, output);
  assert.equal(readFileSync(result.entryPath, "utf8"), transpile(code));
  const run = spawnSync(result.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("compiles fixed arrays that retain closures and share changes across aliases", { skip: !cargoAvailable }, async (t) => {
  const code = readFileSync(new URL("../custom-test/arrays/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, code);
  const result = await compileFile(entry, output);
  assert.equal(readFileSync(result.entryPath, "utf8"), transpile(code));
  const run = spawnSync(result.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});
