import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits frame pacing and cancellable callbacks without building", (t) => {
  const probe = new URL("../custom-test/window-frame-control/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const generated = transpileFile(entry, output);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.match(rust, /jayess_window_frame_schedule::cancel_frame/u);
  assert.match(rust, /jayess_window_pacing::set_fps/u);
  assert.match(rust, /jayess_window_render_queue::stats/u);
  assert.ok(existsSync(join(output, "src", "jayess_window_pixels.rs")));
  assert.equal(existsSync(join(output, "target")), false);
});
