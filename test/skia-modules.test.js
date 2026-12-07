import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("generates a self-contained Skia Cargo project without running Cargo", (t) => {
  const source = readFileSync(new URL("../custom-test/skia-canvas/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  const manifest = readFileSync(project.manifestPath, "utf8");
  assert.match(manifest, /skia_safe = \{ package = "skia-safe", version = "=0\.158\.0" \}/u);
  assert.doesNotMatch(manifest, /image-webp/u);
  assert.match(readFileSync(project.entryPath, "utf8"), /mod jayess_skia_raster;/u);
  assert.match(readFileSync(join(output, "src", "jayess_skia_raster.rs"), "utf8"), /use skia_safe::/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("omits Skia when a named import is unused", (t) => {
  const { entry, output } = fixture(t, 'import { create } from "jayess:image"; function main() { return 42; }');
  const project = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(project.manifestPath, "utf8"), /skia/u);
  assert.equal(existsSync(join(output, "src", "jayess_skia_raster.rs")), false);
});

test("diagnoses malformed colors and explains how to emit a Cargo-backed builtin", (t) => {
  const source = 'import { create } from "jayess:image"; const result = create(1, 1, { red: 1 });';
  const { entry, output } = fixture(t, source);
  assert.throws(() => transpileFile(entry, output), /requires a number 'green' field/u);
  assert.equal(existsSync(output), false);
  assert.throws(() => transpile(source), /requires transpileFile\(\) to emit its Cargo dependency/u);
});
