import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone caller evidence checks known methods, guards, and consumed tasks", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-caller-shapes/src/main.js", import.meta.url));
  assert.equal(runStandalone(buildStandaloneProbe(compiler, entry, join(work, "source-only"), output), [], 42), "42");

  const fields = "class Score { points = 0; label = \"\"; } ";
  const rejected = join(work, "rejected");
  for (const [source, diagnostic] of [
    ['function update(target, value) { target.points = value; } function main() { update(new Score(), "bad"); }',
      /requires number values, got string/u],
    ['class Editor { write(target, key, value) { target[key] = value; } } ' +
      'function select(editor, name) { return editor[name]; } function main() { const edit = select(new Editor(), "write"); ' +
      'const field = "points"; edit(new Score(), field, "bad"); }', /requires number values, got string/u],
    ['function update(target, key, value) { target[key] = value; } function field(flag) { return flag ? "points" : "label"; } ' +
      'function main() { update(new Score(), field(true), false); }', /requires number values, got boolean/u],
    ['function update(target, key) { target[key] = true; } ' +
      'function main() { const settings = { enabled: false }; const alias = settings; update(alias, "missing"); }',
      /Unknown object field 'missing'/u],
    ['import { waitSync } from "jayess:async"; async function update(target, value) { target.points = value; } ' +
      'async function relay(target, value) { await update(target, value); } ' +
      'function main() { const pending = relay(new Score(), "bad"); waitSync(pending); }',
      /requires number values, got string/u],
    ['function update(target, value, enabled) { if (!enabled) return; if (target !== null) { target.points = value; } } ' +
      'function main() { update(new Score(), "bad", true); }', /requires number values, got string/u],
    ['function update(target, value) { target.points = value; } function ignore(target, value) {} ' +
      'function choose(enabled) { return enabled ? update : ignore; } ' +
      'function main() { const selected = choose(true); selected(new Score(), "bad"); }', /requires number values, got string/u],
    ['import { waitSync } from "jayess:async"; async function update(target, value) { target.points = value; } ' +
      'function forward(value) { return value; } async function consume(task) { await task; } ' +
      'function main() { const wait = waitSync; const task = forward(update(new Score(), "bad")); wait(consume(task)); }',
      /requires number values, got string/u],
  ]) {
    const invalid = write("invalid.js", fields + source);
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.match(runStandalone(compiler, [invalid, "", rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
