import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone streams preserve reader, writer, and cursor behavior", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const fixtures = join(work, "custom-test", "hash", "fixtures");
  mkdirSync(fixtures, { recursive: true });
  copyFileSync(new URL("../custom-test/hash/fixtures/input.txt", import.meta.url), join(fixtures, "input.txt"));
  for (const name of ["file-streams", "async-streams", "stream-text", "stream-read-text", "stream-collection", "stream-chunks",
    "stream-copy", "stream-pipe-batch", "stream-cancellation", "collections-file-streams", "collections-subprocess", "hash"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    assert.equal(runStandalone(program, [], 42, undefined, work), "42", name);
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    assert.equal(manifest.includes('package = "ring"'), name === "hash");
  }
});
