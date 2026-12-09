import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/generator-input/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("generator input requires a direct yield and a supported shape", () => {
  assert.throws(() => transpile(`
    import { receive } from "jayess:iterator";
    function main() { receive(42, 0); return 0; }
  `), /iterator.receive requires a direct yield/u);
  assert.throws(() => transpile(`
    import { receive } from "jayess:iterator";
    function* values() { receive(yield* [1], 0); }
    function main() { values(); return 0; }
  `), /iterator.receive requires a direct yield/u);
  assert.throws(() => transpile(`
    import { next } from "jayess:iterator";
    function* values() { yield 1; }
    function main() { const cursor = values(); next(cursor, cursor); return 0; }
  `), /Iterator sends require a supported value shape/u);
});

test("typed input follows suspended yields and native delegation", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of ["sync.js", "async.js"]) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const files = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name))]);
  };

  await t.test("native pulls deliver input once and preserve cursor state", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(files(built), files(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
