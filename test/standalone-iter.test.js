import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone iterator helpers reuse the Node-hosted compiler's native probes", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const probe of ["iter", "iter-callbacks"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url));
    const binary = buildStandaloneProbe(compiler, entry, join(work, probe + "-source"), join(work, probe + "-native"));
    assert.equal(runStandalone(binary, [], 42), "42");
  }
});
