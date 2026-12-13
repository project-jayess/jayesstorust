import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone exceptions preserve payloads and protected control transfers", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const example = fileURLToPath(new URL("../custom-test/standalone-exceptions/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, example, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const recover = write("recover.js", `
    function main() {
      var value = 0;
      try {
        try { value = 19; throw 23; }
        catch (amount) { throw amount; }
        finally { value = value + 1; }
      } catch (amount) { value = value + amount; }
      try { while (true) { break; } throw "first"; }
      finally { throw value; }
    }
  `);
  const failed = buildStandaloneProbe(compiler, recover, join(root, "recover-rust"), join(root, "recover-build"));
  assert.equal(runStandalone(failed, [], 1), "43");

  const invalid = join(root, "invalid");
  const missingHandler = write("missing-handler.js", "function main() { try { return 42; } }");
  assert.match(runStandalone(compiler, [missingHandler, invalid], 1), /Expected 'catch' or 'finally'/u);
  const splitThrow = write("split-throw.js", 'function main() { throw\n"wrong"; }');
  assert.match(runStandalone(compiler, [splitThrow, invalid], 1), /throw value on the same line/u);
  assert.equal(existsSync(invalid), false);
});
