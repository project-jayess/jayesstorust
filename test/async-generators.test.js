import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/async-generators/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("async iterators share resumable state across awaits, yields, and delegation", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(probe).filter((name) => name !== "main.js")) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const files = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name))]);
  };

  await t.test("native pulls preserve completion, failures, and cancellation", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(files(built), files(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("for-await requires an async context and cursor", () => {
  assert.throws(() => transpile("function main() { for await (const item of [1]) {} return 0; }"),
    /For-await-of requires an async body/u);
  assert.throws(() => transpile("function main() { const run = async () => { for await (const item of [1]) {} }; return 0; }"),
    /For-await-of requires an async iterator/u);
});

test("an async iterator cannot acquire a cycle through reassigned storage", () => {
  const source = (body) => `
    import { next } from "jayess:iterator";
    async function* values() { yield 42; }
    function main() { ${body} return 0; }
  `;
  assert.throws(() => transpile(source("const held = { cursor: values() }; held.cursor = values();")),
    /ownership cycle/u);
  assert.throws(() => transpile(source("var cursor = values(); const pull = () => next(cursor); cursor = values(); pull();")),
    /async iterator capture can create an ownership cycle/u);
});
