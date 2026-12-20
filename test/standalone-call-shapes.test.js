import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone calls resolve method receivers, captures, and recursive return alternatives", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const selfHosted = runStandalone(compiler, [join(work, "compiler-app.js"), "", join(work, "self-hosted")], 0);
  const entry = fileURLToPath(new URL("../custom-test/standalone-call-shapes/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(selfHosted, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const prefix = "class Score { points = 0; } ";
  const rejected = join(work, "rejected");
  for (const source of [
    'function make() { return new Score(); } function main() { const factory = make; factory().points = ""; }',
    'function enclose(value) { return (ignored) => value; } function main() { const f = enclose(new Score()); f("x").points = ""; }',
    'class Maker { create(value) { return value; } } function main() { new Maker().create(new Score()).points = ""; }',
    'class Base { make() { return new Score(); } } class Child extends Base { make() { return super.make(); } } ' +
      'function main() { const get = new Child().make; get().points = ""; }',
    'function one(n) { if (n === 0) { return new Score(); } return two(n - 1); } ' +
      'function two(n) { return one(n); } function main() { one(3).points = ""; }',
    'function main() { var score = new Score(); score.points = ""; }',
  ]) {
    const invalid = write("invalid.js", prefix + source);
    const diagnostic = /Class field assignment requires number values, got string/u;
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.match(runStandalone(compiler, [invalid, "", rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
