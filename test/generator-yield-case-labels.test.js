import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("suspending case labels preserve switch syntax checks", () => {
  const source = (body) => `function* values() { switch (0) { ${body} } }`;
  assert.throws(() => transpile(source("case yield* [1]: break;")),
    /Use yield\* as a generator statement or return value/u);
  assert.throws(() => transpile(source("default: break; case yield 1: break; default: break;")),
    /only one default/u);
  assert.throws(() => transpile(source("case 1 + 1: break;")), /requires a literal label/u);
});

test("suspending case labels preserve lazy selection and switch transfers", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-yield-case-labels/src/main.js", import.meta.url), "utf8");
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
