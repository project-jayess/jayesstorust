import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone tar projects select storage support for directory archives", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["archive", "archive-directory"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    assert.match(manifest, /jayess_tar = \{ package = "tar", version = "=0\.4\.46", default-features = false/u);
    assert.equal(manifest.includes('package = "cap-std"'), name === "archive-directory");
    assert.equal(runStandalone(program, [], 42, undefined, work), "42");
  }
});
