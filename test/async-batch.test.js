import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("async batch operations require collections containing only tasks", () => {
  const source = (expression) => `
    import { all, allSettled, resolved } from "jayess:async";
    function main() { ${expression}; return 0; }
  `;
  assert.throws(() => transpile(source("all(resolved(1))")),
    /async\.all requires a fixed array or immutable sequence/u);
  assert.throws(() => transpile(source("allSettled([resolved(1), null])")),
    /async\.allSettled requires async tasks in every slot \(slot 1\)/u);
});

test("async batches preserve input order, types and one-shot settlement", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/async-batch/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(compiled.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
