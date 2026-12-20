import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone caller checks follow tasks through guaranteed composition steps", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-task-shapes/src/main.js", import.meta.url));
  assert.equal(runStandalone(buildStandaloneProbe(compiler, entry, join(work, "source-only"), output), [], 42), "42");
  const rejected = join(work, "rejected");
  const prefix = 'import { all, allSettled, allSettledConcurrent, any, finallyDo, race, rejected, resolved, waitSync } from "jayess:async"; ' +
    'import { snapshot } from "jayess:array"; class Score { points = 0; } async function update(score, value) { score.points = value; } ';
  for (const body of [
    'waitSync(all([update(new Score(), "wrong")]));',
    'const score = new Score(); waitSync(all([resolved(0), update(score, "wrong")]));',
    'waitSync(allSettled([rejected("earlier"), update(new Score(), "wrong")]));',
    'const settle = allSettledConcurrent; const tasks = snapshot([resolved(0), update(new Score(), "wrong")]); waitSync(settle(tasks));',
    'const score = new Score(); waitSync(finallyDo(resolved(0), async () => { await update(score, "wrong"); }));',
    'const score = new Score(); waitSync(race([update(score, "wrong")]));',
    'const score = new Score(); waitSync(any([update(score, "wrong")]));',
  ]) {
    const invalid = write("invalid.js", prefix + 'function main() { ' + body + ' }');
    for (const args of [[invalid, rejected], [invalid, "", rejected]]) {
      assert.match(runStandalone(compiler, args, 1), /requires number values, got string/u);
      assert.equal(existsSync(rejected), false);
    }
  }
  const possible = write("possible.js", prefix +
    'function main() { waitSync(all([rejected("earlier"), update(new Score(), "wrong")])); }');
  assert.equal(existsSync(runStandalone(compiler, [possible, join(work, "possible")], 0)), true);

  const repeated = write("repeated.js", prefix + `
    function ignore(score, value) {}
    async function run(table, score) { table.edit(score, "wrong"); }
    function main() {
      const score = new Score();
      const table = { edit: ignore };
      const once = run(table, score);
      waitSync(once);
      table.edit = update;
      waitSync(once);
    }`);
  const repeatedProgram = buildStandaloneProbe(compiler, repeated, join(work, "repeat-rust"), join(work, "repeat-native"));
  assert.match(runStandalone(repeatedProgram, [], 1), /task already consumed/u);
});
