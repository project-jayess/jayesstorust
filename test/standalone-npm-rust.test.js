import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { stageNativePackages } from "../custom-test/standalone-npm-rust/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone Rust imports resolve through the npm package that owns the source", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = stageNativePackages(root);
  const binary = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  const manifest = readFileSync(join(output, "Cargo.toml"), "utf8");
  assert.match(manifest, /package = "scope-nineteen"/u);
  assert.match(manifest, /package = "scope-twentythree"/u);
  assert.equal(runStandalone(binary, [], 42), "42");

  writeFileSync(join(dirname(dirname(entry)), "package.json"), JSON.stringify({
    jayess: { rustCrates: { arithmetic: {
      packageName: "scope-nineteen", path: "node_modules/native-nineteen/native", functions: { value: 0 },
    } } },
  }));
  const override = join(root, "override");
  const replaced = buildStandaloneProbe(compiler, entry, join(root, "override-rust"), override);
  assert.doesNotMatch(readFileSync(join(override, "Cargo.toml"), "utf8"), /scope-twentythree/u);
  assert.equal(runStandalone(replaced, [], 38), "38");
});
