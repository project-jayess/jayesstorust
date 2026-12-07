import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits animation range attributes and timeline calls without decoding assets", (t) => {
  const probe = new URL("../custom-test/skia-scene-playback/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.ok(rust.includes('starttime=\\"310\\"'));
  assert.match(rust, /jayess_skia_scene::tick_animations\(/u);
  assert.equal(existsSync(join(output, "target")), false);
});
