import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const sample = new URL("../custom-test/standalone-rust-collections/", import.meta.url);

test("standalone Rust collections preserve nesting, width, and borrowed output ownership", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("src/main.js", sample));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const settings = write("width/package.json", JSON.stringify({
    jayess: { rustCrates: { collections: {
      path: fileURLToPath(new URL("native/", sample)), packageName: "standalone-native-collections",
      signatures: { totals: { parameters: ["Option<Vec<[[i16; 32]; 32]>>"], result: "Vec<i16>" } },
    } } },
  }));
  const rejected = join(work, "rejected");
  const invalid = write("invalid.js", 'import { totals } from "rust:collections";');
  assert.match(runStandalone(compiler, [invalid, rejected, "", settings], 1), /at most 256 expanded slots/u);
  assert.equal(existsSync(rejected), false);
});
