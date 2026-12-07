import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("object shorthand resolves bindings and checks duplicate fields", () => {
  assert.throws(() => transpile("function main() { const item = { missing }; return 0; }"), /Unknown binding|Unknown identifier/u);
  assert.throws(() => transpile("function main() { const a = 42; const item = { a, a: 21 }; return 0; }"),
    /Duplicate object field 'a'/u);
});

test("object shorthand captures the current value and composes with spread", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/object-shorthand/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
