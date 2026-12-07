import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("suspended entries preserve initializer and literal shape diagnostics", () => {
  const source = (body) => `function* values() { ${body} } function main() { values(); return 0; }`;
  assert.throws(() => transpile(source("const data = [data, (yield 1)];")), /Cannot use 'data' before its declaration/u);
  assert.throws(() => transpile(source("return { repeated: 1, repeated: (yield 1) };")), /Duplicate object field 'repeated'/u);
  assert.throws(() => transpile(source('const key = "x"; return { [key]: (yield 1) };')),
    /Computed object keys require a finite choice of string literals/u);
});

for (const probe of ["generator-array-entries", "generator-object-entries"]) {
  test(`${probe} saves earlier values and spread slots before suspension`, { skip: !cargoAvailable }, async (t) => {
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
