import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("file stream operations validate handle direction before emitting Rust", () => {
  const wrongDirection = [
    ['readChunkSync(openWriteSync("data"), 1)', /requires a readable stream/u],
    ['writeChunkSync(openReadSync("data"), fromUtf8("a"))', /require fileWriteStream/u],
  ];
  for (const [operation, diagnostic] of wrongDirection) {
    assert.throws(() => transpile(`
      import { openReadSync, openWriteSync, readChunkSync, writeChunkSync } from "jayess:stream";
      import { fromUtf8 } from "jayess:bytes";
      function main() { ${operation}; return 0; }
    `), diagnostic);
  }
});

test("native file streams preserve binary chunks, cursor and close state", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/file-streams/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const data = join(cwd, "jayess-stream-probe.bin");
  assert.equal(existsSync(data), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(existsSync(data), false);
});
