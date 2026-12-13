import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone path helpers share native lexical and volume rules", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const root = process.platform === "win32" ? "C:\\" : "/";
  const examples = [
    ["path-lexical", join(root, "project", "main.js")],
    ["path-parts", join(root, "project", "archive.tar.gz")],
    ["path-resolution", join("..", "tests", "probe.js")],
  ];
  for (const [name, expected] of examples) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const executable = buildStandaloneProbe(compiler, entry, join(work, `${name}-rust`), join(work, name));
    assert.equal(runStandalone(executable, [], 42), expected);
  }
});
