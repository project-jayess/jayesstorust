import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("bounded text readers check stream direction and byte limit type", () => {
  assert.throws(() => transpile(`
    import { readTextSync, openWriteSync } from "jayess:stream";
    function main() { readTextSync(openWriteSync("file"), 1); return 0; }
  `), /requires a readable stream/u);
  assert.throws(() => transpile(`
    import { readLines, openReadSync } from "jayess:stream";
    function main() { readLines(openReadSync("file"), "1"); return 0; }
  `), /Stream byte limit require number/u);
});

test("bounded text and line reads preserve file and subprocess cursor behavior", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/stream-read-text/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
