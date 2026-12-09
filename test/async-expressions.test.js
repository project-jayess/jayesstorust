import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("async expression syntax keeps contextual names and checks await boundaries", () => {
  assert.doesNotThrow(() => transpile(`
    function main() {
      const async = async => async + 1;
      return async
        (41);
    }
  `));
  assert.throws(() => transpile("function main() { const f = async\n(x) => x; return 0; }"), SyntaxError);
  assert.throws(() => transpile("function main() { const f = async function* () { const nested = () => yield 42; }; return 0; }"),
    SyntaxError);
  assert.throws(() => transpile("function main() { const f = async () => () => await 42; return 0; }"),
    /Await requires an async function body/u);
  assert.throws(() => transpile("function main() { const f = async (x) => { const x = 1; }; return 0; }"),
    /Duplicate binding 'x'/u);
});

test("async function expressions and arrows preserve captures and defer task bodies", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/async-expressions/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
