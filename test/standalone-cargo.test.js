import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const example = new URL("../custom-test/standalone-cargo/", import.meta.url);

test("standalone Cargo declarations merge build features and resolve from their manifest", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("src/main.js", example));
  const binary = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");
  const manifest = readFileSync(join(output, "Cargo.toml"), "utf8");
  assert.equal(manifest.match(/package = "standalone-cargo-features"/gu).length, 1);
  assert.match(manifest, /version = "0.1", default-features = false, features = \["left", "right"\]/u);
  assert.match(manifest, /jayess_toml = \{ package = "toml"/u);

  const alternate = write("alternate.toml", "[dependencies]\nlow = { git = \"https://example.invalid/repo\" }\n");
  const invalid = join(root, "invalid");
  assert.match(runStandalone(compiler, [entry, invalid, "", "", alternate], 1), /require a local path or crates.io version/u);
  assert.equal(existsSync(invalid), false);
});
