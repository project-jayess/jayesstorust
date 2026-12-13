import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone shape flow links class and generator evidence before writing projects", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const probe of ["standalone-shape-flow", "standalone-generator-shapes"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url));
    const binary = buildStandaloneProbe(compiler, entry, join(work, probe + "-rust"), join(work, probe + "-native"));
    assert.equal(runStandalone(binary, [], 42), "42");
  }
  const models = 'import { forward, Score } from "./models.js"; ';
  write("models.js", 'export class Score { points = initial(); } function initial() { return 1; } ' +
    'export function forward(value = new Score()) { return value; }');
  const rejected = join(work, "rejected");
  for (const [source, diagnostic] of [
    ['function main() { const score = forward(); score.points = "wrong"; }', /Class field assignment requires number/u],
    ['function wrap(value) { return forward(value); } function main() { wrap(new Score()).points = false; }',
      /Class field assignment requires number/u],
    ['class Child extends Score { points = wrong(); } function wrong() { return "wrong"; }',
      /An inherited field 'points' must retain its type/u],
    ['function wrong() { return "wrong"; } function main() { const score = new Score(); score.points = wrong(); }',
      /Class field assignment requires number/u],
    ['import { completion, next } from "jayess:iterator"; function* inner() { return new Score(); } ' +
      'function* outer() { return yield* inner(); } function main() { const cursor = outer(); next(cursor); ' +
      'completion(cursor, new Score()).value.points = "wrong"; }', /Class field assignment requires number/u],
  ]) {
    const entry = write("rejected.js", models + source);
    assert.match(runStandalone(compiler, [entry, rejected], 1), diagnostic);
    assert.match(runStandalone(compiler, [entry, "", rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
