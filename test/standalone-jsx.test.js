import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone JSX lowers scalar props, components, and retained child markup", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-jsx/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(work, "rust"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  for (const [markup, diagnostic] of [
    ["<scene></group>", /Expected closing tag/u],
    ['<scene id="first" id="second"/>', /Duplicate markup attribute/u],
    ["<button onClick={() => null}/>", /Markup attributes require scalar values/u],
  ]) {
    const rejected = write("rejected.js", `function main() { const node = ${markup}; return 0; }`);
    const project = join(work, "rejected");
    assert.match(runStandalone(compiler, [rejected, project], 1), diagnostic);
    assert.equal(existsSync(project), false);
  }
});
