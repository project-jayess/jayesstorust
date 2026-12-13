import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone URL helpers preserve authorities and raw query fields without a dependency", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const source = join(work, "source-only");
  const entry = fileURLToPath(new URL("../custom-test/url/src/main.js", import.meta.url));
  assert.equal(runStandalone(buildStandaloneProbe(compiler, entry, source, output), [], 42), "42");
  assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);

  const invalid = write("invalid.js", 'import { format } from "jayess:url"; function main() { format({ host: 42 }); }');
  const program = runStandalone(compiler, [invalid, "", join(work, "invalid")], 0);
  assert.match(runStandalone(program, [], 1), /url\.format requires a string or null 'host' field/u);
});
