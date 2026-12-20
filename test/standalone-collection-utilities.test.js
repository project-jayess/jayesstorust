import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone collection and event handles preserve identity and reject owner cycles", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const [name, status, expected] of [
    ["collections-map", 42, "42"], ["collections-map-identity", 42, "42"],
    ["collections-set", 42, "42"], ["collections-set-identity", 42, "42"],
    ["collections-json-identity", 42, "42"], ["events", 0, "12111"],
    ["standalone-collection-ownership", 42, "42"],
  ]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
    assert.equal(runStandalone(program, [], status), expected, name);
  }
});
