import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("async retry validates its callback and count types", () => {
  const importRetry = 'import { retry } from "jayess:async";';
  assert.throws(() => transpile(`${importRetry} function main() { retry(42, 2); return 0; }`),
    /async\.retry requires a callback with no parameters/u);
  assert.throws(() => transpile(`${importRetry} function main() { retry(() => 42, null); return 0; }`),
    /Async retry attempt counts require number/u);
});

test("native async retry consumes fresh callback results and preserves the final failure", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/async-retry/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
