import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("suspending calls retain their call and argument checks", () => {
  const source = (body) => `function* values() { ${body} } function main() { values(); return 0; }`;
  assert.throws(() => transpile(source("const target = 0; return target(yield 1);")), /Binding 'target' is not callable/u);
  assert.throws(() => transpile(source("const target = (...items) => 0; return target(...1, yield 1);")),
    /spread requires a fixed array/u);
  assert.throws(() => transpile(source("const target = 0; return target((yield 1), (yield 2));")),
    /Binding 'target' is not callable/u);
  assert.doesNotThrow(() => transpile(source("return null?.(yield unreachable());")));
});

function rustSources(root) {
  const directory = join(root, "src");
  return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
}

for (const [name, dependencies] of [
  ["generator-call-arguments", []],
  ["generator-call-target", ["actions.js"]],
  ["generator-optional-call", []],
]) {
  test(`${name} preserves call order across a yield`, { skip: !cargoAvailable }, async (t) => {
    const project = new URL(`../custom-test/${name}/src/`, import.meta.url);
    const source = readFileSync(new URL("main.js", project), "utf8");
    const { entry, output, write } = fixture(t, source);
    for (const file of dependencies) write(file, readFileSync(new URL(file, project), "utf8"));
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly);
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    if (!dependencies.length) assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
    const compiled = await compileFile(entry, output);
    assert.deepEqual(rustSources(sourceOnly), rustSources(output));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
}
