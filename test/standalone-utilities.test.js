import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone utilities run the shared data and test runner probes", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["csv", "glob", "form", "assertions", "test-runner", "color", "layout"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
    assert.equal(runStandalone(program, [], 42), "42");
  }
});
