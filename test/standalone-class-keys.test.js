import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone classes define computed keys once and reserve finite choices", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-class-keys/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const collision = write("collision.js", `
    function choose(value) { return value; }
    const name = true ? "chosen" : "reserved";
    class Parent { [name] = 1; }
    class Child extends Parent { [choose("reserved")]() {} }
    function main() { return 0; }
  `);
  const invalid = buildStandaloneProbe(compiler, collision, join(work, "collision-rust"), join(work, "collision-build"));
  assert.match(runStandalone(invalid, [], 1), /'reserved' overlaps an inherited member/u);

  const rejected = join(work, "rejected");
  for (const [source, diagnostic] of [
    ["class Invalid { [42] = 0; }", /Computed class name requires string values/u],
    ['class Invalid { one = 1; [true ? "one" : "two"]() {} }', /Duplicate class member 'one'/u],
  ]) {
    assert.match(runStandalone(compiler, [write("invalid-key.js", source), rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
