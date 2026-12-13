import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone math and number modules run the same numeric probe", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const example = fileURLToPath(new URL("../custom-test/numeric-modules/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, example, join(root, "rust-only"), output);
  assert.deepEqual(runStandalone(program, [], 42).split(/\r?\n/u), ["3", "-1", "2", "42"]);

  const more = write("extra.js", `
    import { atan2, cos, min, sin } from "jayess:math";
    function main() {
      const extrema = min;
      if (extrema(...[2, 1, 3]) !== 1 || atan2(0, 1) !== 0 || sin(0) !== 0 || cos(0) !== 1) { return 1; }
      return 42;
    }
  `);
  const binary = buildStandaloneProbe(compiler, more, join(root, "extra-rust"), join(root, "extra-build"));
  assert.equal(runStandalone(binary, [], 42), "");

  const invalid = join(root, "invalid");
  const wrongKind = write("kind.js", 'import { abs } from "jayess:math"; function main() { return abs("42"); }');
  assert.match(runStandalone(compiler, [wrongKind, invalid], 1), /Call argument requires number values, got string/u);
  assert.equal(existsSync(invalid), false);
});
