import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("stream collectors check reader direction and limit type before emitting Rust", () => {
  assert.throws(() => transpile(`
    import { collectText, openWriteSync } from "jayess:stream";
    function main() { collectText(openWriteSync("file"), 10); return 0; }
  `), /requires a readable stream/u);
  assert.throws(() => transpile(`
    import { collectBytesSync, openReadSync } from "jayess:stream";
    function main() { collectBytesSync(openReadSync("file"), "10"); return 0; }
  `), /Stream byte limit require number values/u);
});

test("stream collection shares cursors and enforces byte bounds in both compiler modes", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/stream-collection/src/main.js", import.meta.url), "utf8");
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
