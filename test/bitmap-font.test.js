import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["bitmap-font", "custom bitmap fonts measure and draw through Skia"],
  ["font-registry", "the bundled bitmap font can be used and the default can be replaced"],
  ["bitmap-font-alignment", "aligned bitmap text positions each line and clips to its bounds"],
  ["bitmap-font-file", "JSON bitmap fonts load at runtime and register after validation"],
  ["bitmap-glyph-metrics", "glyph metrics distinguish present, fallback, missing, and newline glyphs"],
  ["system-font", "system font discovery preserves a fixed bitmap fallback and registry state"],
  ["canvas-text", "canvas text selects registered fonts and wraps text boxes"],
  ["canvas-text-box-metrics", "text-box metrics use the drawing path's wrapped lines"],
  ["skia-scene-font-registry", "XML scene text and shape labels draw with registered fonts"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(existsSync(join(dirname(output), "glyphs.json")), false);
  assert.equal(existsSync(join(sourceOnly, "src", "jayess_bitmap_font_file.rs")), probe === "bitmap-font-file");
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
