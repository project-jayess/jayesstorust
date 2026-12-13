import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone string helpers preserve Unicode and diagnose invalid argument kinds", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/string/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const invalid = write("invalid.js", `
    import { startsWith } from "jayess:string";
    function main() { startsWith("42", 4); return 0; }
  `);
  const rejected = join(root, "rejected");
  assert.match(runStandalone(compiler, [invalid, rejected], 1), /Call argument requires string/u);
  assert.equal(existsSync(rejected), false);
});
