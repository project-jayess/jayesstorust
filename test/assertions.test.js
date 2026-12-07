import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("assertions reuse Jayess equality, truthiness, and exceptions", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/assertions/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("validates assertion messages and callbacks", () => {
  assert.throws(() => transpile('import { ok } from "jayess:assert"; function main() { ok(true, 1); return 0; }'),
    /Assertion message/u);
  assert.throws(() => transpile('import { throws } from "jayess:assert"; function main() { throws(x => x); return 0; }'),
    /callback with no parameters/u);
});
