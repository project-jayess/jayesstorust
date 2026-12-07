import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

for (const [probe, dependency, symbol, parameters] of [
  ["skia-raster", "jayess-skia-probe", "render_scene", 2],
  ["skia-window", "jayess-skia-window-probe", "show_scene", 0],
]) {
  test(`${probe} emits its Skia bridge as a Cargo dependency without building it`, (t) => {
    const local = new URL(`../custom-test/${probe}/`, import.meta.url);
    const source = readFileSync(new URL("src/main.js", local), "utf8");
    const native = fileURLToPath(new URL("native/", local));
    const { entry, output } = fixture(t, source);
    const result = transpileFile(entry, output, {
      rustCrates: { [dependency]: { path: native, functions: { [symbol]: parameters } } },
    });
    assert.ok(readFileSync(result.manifestPath, "utf8").includes(`package = "${dependency}"`));
    assert.ok(readFileSync(result.entryPath, "utf8").includes(`::r#${symbol}(`));
    assert.equal(existsSync(join(output, "target")), false);
  });
}
