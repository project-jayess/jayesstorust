import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone channels transfer FIFO snapshots and batch workers retain job order", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-worker-queues/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const source = write("unsafe-batch.js", `
    import { runAll } from "jayess:workqueue";
    var shared = 42;
    function read() { return shared; }
    function main() { runAll([{ callback: read, args: [] }]); }
  `);
  const rejected = join(work, "rejected");
  assert.match(runStandalone(compiler, [source, rejected], 1), /Worker functions cannot access module state/u);
  assert.equal(existsSync(rejected), false);
});
