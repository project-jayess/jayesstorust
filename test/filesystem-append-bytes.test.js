import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("binary append enforces the byte-handle argument type", () => {
  assert.throws(() => transpile(`
    import { appendBytesSync } from "jayess:fs";
    function main() { appendBytesSync("append.bin", "text"); return 0; }
  `), /appendBytesSync.*require bytes/u);
});

test("binary append preserves file contents across synchronous, deferred, and background calls", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-append-bytes/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const file = join(cwd, "append.bin");
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(file), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.deepEqual(readFileSync(file), Buffer.from([255, 0, 42]));
});
