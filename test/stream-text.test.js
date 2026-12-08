import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("text stream operations check text and stream direction during transpilation", () => {
  assert.throws(() => transpile(`
    import { openWriteSync, writeLine } from "jayess:stream";
    function main() { writeLine(openWriteSync("output"), 42); return 0; }
  `), /string/u);
  assert.throws(() => transpile(`
    import { openReadSync, pipeTextSync } from "jayess:stream";
    function main() { const reader = openReadSync("input"); pipeTextSync(reader, reader, 1); return 0; }
  `), /Stream pipe destination/u);
});

test("text streams preserve UTF-8 and report malformed input in both compiler modes", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/stream-text/src/main.js", import.meta.url), "utf8");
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
