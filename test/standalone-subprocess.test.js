import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone subprocesses preserve input, output cursors, and termination state", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const [name, file = "main.js"] of [
    ["subprocess-run"], ["subprocess-task"], ["subprocess-input"], ["subprocess-stdout"], ["subprocess-streams"],
    ["subprocess-timeout"], ["subprocess-cancellation"], ["subprocess-handles"], ["subprocess-pipeline"],
    ["subprocess-pipeline", "controls.js"],
  ]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/${file}`, import.meta.url));
    const label = `${name}-${file.slice(0, -3)}`;
    const source = join(work, `${label}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${label}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    if (name === "subprocess-stdout") { assert.match(manifest, /package = "jayess-subprocess-stdout-probe", path =/u); }
    else if (name === "subprocess-pipeline") { assert.match(manifest, /package = "jayess-pipeline-probe", path =/u); }
    else { assert.doesNotMatch(manifest, /\[dependencies\]/u); }
    assert.equal(runStandalone(program, [], 42, undefined, work), "42", label);
  }
});
