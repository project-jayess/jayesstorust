import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("stream piping checks both destinations and every batch pair", () => {
  assert.throws(() => transpile(`
    import { openReadSync, openWriteSync, teeSync } from "jayess:stream";
    function main() { const reader = openReadSync("in"); teeSync(reader, openWriteSync("out"), reader, 2); return 0; }
  `), /Stream pipe destination/u);
  assert.throws(() => transpile(`
    import { openReadSync, openWriteSync, pipeAll } from "jayess:stream";
    function main() {
      const reader = openReadSync("in");
      pipeAll([{ read: reader, write: openWriteSync("out") }, { read: reader, write: reader }], 2);
      return 0;
    }
  `), /pairs require a readable 'read' field and a file writer 'write' field/u);
});

test("tee and batch pipes preserve byte order, handle capture, and compiler output", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/stream-pipe-batch/src/main.js", import.meta.url), "utf8");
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
