import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("saved operands respect pending declarations and terminal returns", () => {
  assert.throws(() => transpile(`
    function* values() { const item = item + ((yield 1) ?? 0); }
    function main() { values(); return 0; }
  `), /Cannot use 'item' before its declaration/u);
  assert.throws(() => transpile(`
    function* values() { const item = ((yield 1) ?? item) + ((yield 2) ?? 0); }
    function main() { values(); return 0; }
  `), /Cannot use 'item' before its declaration/u);
  assert.doesNotThrow(() => transpile(`
    function* values() { return 19 + ((yield 1) ?? 23); missing(); }
    function main() { values(); return 0; }
  `));
});

for (const [probe, behavior] of [
  ["generator-staged-operands", "save evaluated values and restart loop tests in order"],
  ["generator-staged-control", "resume across loop headers, cleanup, and throws"],
  ["generator-index-operands", "retain the indexed receiver across suspension"],
]) test(`generator operands ${behavior}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
