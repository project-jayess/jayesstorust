import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("lazy expressions still check logical operand types and pending declarations", () => {
  const source = (body) => `function* values() { ${body} } function main() { values(); return 0; }`;
  assert.throws(() => transpile(source("return true && ((yield 1) ?? 2);")), /Logical operand types require boolean/u);
  assert.throws(() => transpile(source("const item = item ? (yield 1) : 0;")), /Cannot use 'item' before its declaration/u);
  assert.doesNotThrow(() => transpile(source("return true ? yield : 42;")));
});

test("an optional subscript on a null receiver skips its yield operand", () => {
  assert.doesNotThrow(() => transpile(`
    function* values() { return null?.[(yield unreachable()) ?? 0]; }
    function main() { values(); return 0; }
  `));
});

for (const probe of ["generator-lazy-operands", "generator-conditional-operands", "generator-optional-index"]) {
  test(`${probe} selects and resumes one branch`, { skip: !cargoAvailable }, async (t) => {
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
}
