import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits the deferred window render path in source-only mode", (t) => {
  const probe = new URL("../custom-test/window-render-queue/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const { entryPath } = transpileFile(entry, output);
  assert.match(readFileSync(entryPath, "utf8"), /jayess_window::request_render/u);
  assert.ok(existsSync(join(output, "src", "jayess_window_render_queue.rs")));
  assert.equal(existsSync(join(output, "target")), false);
});
