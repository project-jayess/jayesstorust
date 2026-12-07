import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("channel message types still reject nested cancellation handles", () => {
  assert.throws(() => transpile(`
    import { createCancellationToken } from "jayess:async";
    import { create } from "jayess:channel";
    function main() { create({ token: createCancellationToken() }); return 0; }
  `), /transferable message example without handles/u);
});

test("a native worker cancels a blocking subprocess after launch", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/thread-cancellation/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 12000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(existsSync(join(cwd, "thread-cancellation.ready")), false);
});
