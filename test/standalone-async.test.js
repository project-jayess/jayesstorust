import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone async defers bodies and preserves captures and protected control flow", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-async/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const rejected = join(work, "rejected");
  for (const [source, diagnostic] of [
    ["async function main() { return 42; }", /main must be synchronous/u],
    ["function main() { return await 42; }", /await requires an async function body/u],
    ["async function read() { return await 42; }", /await requires task values, got number/u],
    ["async function read(arg = await 42) { return arg; }", /await requires an async function body/u],
    ["async function read(task) { const f = () => await task; return f(); }", /await requires an async function body/u],
    ["async\nfunction read() { return 42; }", /Keep async and function on the same line/u],
  ]) {
    const invalid = write("invalid.js", source);
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
