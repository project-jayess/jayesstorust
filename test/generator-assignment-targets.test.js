import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("suspending assignments retain slot, mutability, and ownership checks", () => {
  const source = (body) => `function* values() { ${body} } function main() { values(); return 0; }`;
  assert.throws(() => transpile(source("const item = { score: 0 }; item.score = yield 42;")),
    /Assignments to this field require number values/u);
  assert.throws(() => transpile(source("const item = [0]; item[2] = (yield 1) ?? 42;")),
    /Assigning beyond the fixed array length/u);
  assert.throws(() => transpile(source('const item = { score: 0 }; item["missing"] = (yield 1) ?? 42;')),
    /Assigning a new object field/u);
  assert.throws(() => transpile(source("const score = 0; [score] = (yield 1) ?? [42];")),
    /Cannot assign to const 'score'/u);
  assert.throws(() => transpile(source("const item = { fn: () => 0 }; item.fn = (yield 1) ?? (() => 42);")),
    /Assigning a field that can hold a closure/u);
});

for (const probe of ["generator-assignment-targets", "generator-assignment-headers"]) {
  test(`${probe} preserves the phases of a suspended write`, { skip: !cargoAvailable }, async (t) => {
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
