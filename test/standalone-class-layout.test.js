import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone class layouts check known inherited field kinds and reserve computed names before emission", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-class-layout/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  write("base.js", 'export class Base { points = 0; static points = 0; ["reserved"]() {} }');
  const failed = join(work, "rejected");
  const prefix = 'import { Base } from "./base.js"; ';
  for (const [source, diagnostic] of [
    ['class Derived extends Base { points = "wrong"; }', /An inherited field 'points' must retain its type/u],
    ['class Derived extends Base { reserved = 1; }', /Computed class name 'reserved' overlaps an inherited member/u],
    ['function main() { const value = new Base(); const alias = value; alias["points"] = "wrong"; }',
      /Class field assignment requires number/u],
    ['class Derived extends Base {} function main() { Derived.points = "wrong"; }', /Class field assignment requires number/u],
  ]) {
    assert.match(runStandalone(compiler, [write("bad-layout.js", prefix + source), failed], 1), diagnostic);
    assert.equal(existsSync(failed), false);
  }
});
