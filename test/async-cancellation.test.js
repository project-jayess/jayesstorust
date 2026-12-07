import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("cancellation tasks validate inputs and select their runtime by reachability", () => {
  const imports = 'import { createCancellationToken, sleepWithCancellation, waitSync, whenCancelled } from "jayess:async";';
  const runtime = /fn jayess_wait_for_cancellation\(/u;
  assert.match(transpile(`${imports} function main() { waitSync(whenCancelled(createCancellationToken())); return 42; }`), runtime);
  assert.match(transpile(`${imports} function main() { waitSync(sleepWithCancellation(0, createCancellationToken())); return 42; }`), runtime);
  assert.doesNotMatch(transpile(`${imports} function main() { createCancellationToken(); return 42; }`), runtime);
  assert.throws(() => transpile(`${imports} function main() { whenCancelled("wrong"); return 0; }`),
    /Arguments to 'whenCancelled' require cancellationToken/u);
});

test("native cancellation waits wake for a scheduled callback and an independent worker", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/async-cancellation/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const target = join(dirname(output), "source-only");
  const generated = transpileFile(entry, target);
  assert.equal(existsSync(join(target, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
