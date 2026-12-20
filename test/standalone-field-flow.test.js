import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const score = "class Score { points = 0; }\n";
const writeScore = "function write(target, value) { target.points = value; }\n";
const ignore = "function ignore(target, value) {}\n";
const mismatch = /requires number values, got string/u;

const failingPrograms = [
  score + writeScore + ignore + `
    function install(table, key, handler) { table[key] = handler; }
    function main() {
      const score = new Score();
      const slot = { edit: ignore };
      var alias = slot;
      install(alias, "edit", write);
      slot.edit(score, "bad");
    }`,
  score + writeScore + `
    class Box {
      current = new Score();
      store(value) { this.current = value; }
      read() { return this.current; }
    }
    function main() {
      const score = new Score();
      const box = new Box();
      const alias = box;
      alias.store(score);
      write(box.read(), "bad");
    }`,
  'import { waitSync } from "jayess:async";\n' + score + `
    async function update(target, value) { target.points = value; }
    function main() {
      const score = new Score();
      const slot = { task: null };
      slot.task = update(score, "bad");
      waitSync(slot.task);
    }`,
  score + writeScore + ignore + `
    function swap(table) { table.edit = ignore; return "bad"; }
    function main() {
      const score = new Score();
      const table = { edit: write };
      table.edit(score, swap(table));
    }`,
  score + `
    class Label { points = ""; }
    function exchange(box, replacement) { box.current = replacement; return "bad"; }
    function main() {
      const score = new Score();
      const label = new Label();
      const box = { current: score };
      box.current.points = exchange(box, label);
    }`,
  'import { hasEnv } from "jayess:process";\n' + score + writeScore + `
    function main() {
      const score = new Score();
      const table = { current: null };
      const alias = table;
      if (hasEnv("JAYESS_FIELD_FLOW_TEST")) { alias.current = score; }
      else { table.current = score; }
      write(table.current, "bad");
    }`,
];

test("standalone caller analysis follows mutable field identities and evaluation order", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-field-flow/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const rejected = join(work, "rejected");
  for (const [index, source] of failingPrograms.entries()) {
    const invalid = write(`invalid-${index}.js`, source);
    assert.match(runStandalone(compiler, [invalid, rejected], 1), mismatch);
    assert.match(runStandalone(compiler, [invalid, "", rejected], 1), mismatch);
    assert.equal(existsSync(rejected), false);
  }
});
