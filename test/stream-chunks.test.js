import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("chunk iterators validate readers and counts during transpilation", () => {
  assert.throws(() => transpile(`
    import { chunks, openWriteSync } from "jayess:stream";
    function main() { chunks(openWriteSync("output"), 4, 2); return 0; }
  `), /requires a readable stream/u);
  assert.throws(() => transpile(`
    import { chunksSync, openReadSync } from "jayess:stream";
    function main() { chunksSync(openReadSync("input"), 4, "2"); return 0; }
  `), /Stream chunk count require number/u);
});

test("native chunk iterators share cursors, honor limits, and stop at EOF", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/stream-chunks/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
