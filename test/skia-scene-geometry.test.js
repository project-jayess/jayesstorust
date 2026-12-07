import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits anchored scene geometry and its update without invoking Cargo", (t) => {
  const probe = new URL("../custom-test/skia-scene-geometry/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.ok(rust.includes('points=\\"(0,0), (20,0), (40,12)\\"'));
  assert.match(rust, /jayess_skia_scene::set_attribute/u);
  assert.equal(existsSync(join(output, "target")), false);
});
