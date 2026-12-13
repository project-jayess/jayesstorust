import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone workers copy values, rethrow on the caller, and participate in task selection", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-workers/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const failed = join(work, "rejected");
  const thread = 'import { spawn } from "jayess:thread";';
  for (const [source, diagnostic] of [
    ["const score = 42; function read() { return score; } function worker() { return read(); } function main() { spawn(worker, []); }",
      /Worker functions cannot access module state/u],
    ["async function worker() { return 42; } function main() { spawn(worker, []); }", /requires a synchronous worker/u],
    ["function main() { spawn(() => 42, []); }", /requires a named Jayess function/u],
  ]) {
    assert.match(runStandalone(compiler, [write("invalid-worker.js", thread + source), failed], 1), diagnostic);
    assert.equal(existsSync(failed), false);
  }
});
