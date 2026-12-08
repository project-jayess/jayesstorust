import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("suspending patterns diagnose premature bindings and invalid projections", () => {
  const program = (body) => `
    const later = 19;
    function* values() { ${body} }
    function main() { values(); return 0; }
  `;
  assert.throws(() => transpile(program("yield 0; yield later; const [later = yield 1] = [null];")),
    /Cannot use 'later' before its declaration/u);
  assert.throws(() => transpile(program("const [first = (yield 1) ?? later, later] = [null, 23];")),
    /Cannot use 'later' before its declaration/u);
  assert.throws(() => transpile(program("for (const [later = yield 1] = (yield later) ?? [null]; false;) {}")),
    /Cannot use 'later' before its declaration/u);
  assert.throws(() => transpile(program("for (const [item = yield 1, item] of [[null, 42]]) {}")),
    /Duplicate binding 'item'/u);
  assert.throws(() => transpile(program('const { [(yield "key") ?? 1]: value } = { score: 42 };')),
    /Object keys require string/u);
  assert.throws(() => transpile(program("const [[], value = yield 1] = [19, null];")),
    /An array pattern requires an array value/u);
  assert.doesNotThrow(() => transpile(program("const [value = yield unreachable()] = [42]; return value;")));
});

test("generator patterns suspend and resume in projection order", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/generator-patterns/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["assignments.js", "declarations.js", "loops.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const rustSources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
  };
  assert.deepEqual(rustSources(compiled), rustSources(generated));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
