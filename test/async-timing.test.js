import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const timerRuntime = /fn jayess_timer_sleep_until\(/u;

test("the timer runtime follows live timed tasks in standalone output", () => {
  const imports = 'import { delay, sleep, resolved, waitSync } from "jayess:async";';
  assert.match(transpile(`${imports} function main() { return waitSync(delay(42, 0)); }`), timerRuntime);
  assert.match(transpile(`${imports} function main() { waitSync(sleep(0)); return 42; }`), timerRuntime);
  assert.doesNotMatch(transpile(`${imports} function main() { return waitSync(resolved(42)); }`), timerRuntime);
  assert.throws(() => transpile(`${imports} function main() { delay(42, "soon"); return 0; }`),
    /Async delay durations require number/u);
});

test("a pruned timed export leaves the timer runtime out of the project", (t) => {
  const { entry, output, write } = fixture(t, `
    import { ready } from "./clock.js";
    import { waitSync } from "jayess:async";
    function main() { return waitSync(ready()); }
  `);
  write("clock.js", `
    import { delay, resolved } from "jayess:async";
    export function ready() { return resolved(42); }
    export function later() { return delay(42, 1); }
  `);
  const generated = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(generated.entryPath, "utf8"), timerRuntime);
});

test("a timed task in a named module pulls in the runtime without a timers import", async (t) => {
  const { entry, output, write } = fixture(t, `
    import { prepare } from "./clock.js";
    import { waitSync } from "jayess:async";
    function main() { return waitSync(prepare()); }
  `);
  write("clock.js", `
    import { delay, sleep } from "jayess:async";
    export async function prepare() { await sleep(0); return await delay(42, 0); }
  `);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.match(readFileSync(generated.entryPath, "utf8"), timerRuntime);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the async-only project compiles and runs", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    verifyExecutable(compiled.executablePath);
  });
});

test("a delayed task preserves evaluation order and pumps the timer queue", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/async-timing/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  verifyExecutable(compiled.executablePath, "42");
});

function verifyExecutable(path, stdout = "") {
  const run = spawnSync(path, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), stdout);
}
