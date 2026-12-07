import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits stored window callbacks and frame scheduling without running Cargo", (t) => {
  const source = readFileSync(new URL("../custom-test/window-listeners/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  const rust = readFileSync(project.entryPath, "utf8");
  for (const symbol of ["add_listener", "remove_listener", "dispatch_registered", "request_frame"]) {
    assert.ok(rust.includes(`jayess_window_callbacks::${symbol}(`));
  }
  assert.equal(existsSync(join(output, "target")), false);
});

test("rejects a stored listener that captures its own window", (t) => {
  const { entry, output } = fixture(t, `
    import * as window from "jayess:window";
    function main() {
      const view = window.create({ title: "Unsafe capture", width: 32, height: 32 });
      window.addEventListener(view, "close", (event, active) => { window.hide(view); });
      return 0;
    }
  `);
  assert.throws(() => transpileFile(entry, output), /Stored window callbacks require cycle-safe captures/);
  assert.equal(existsSync(output), false);
});

test("window projects share the timer deadline queue when both modules are used", (t) => {
  const source = readFileSync(new URL("../custom-test/window-timer-dispatch/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  const rust = readFileSync(project.entryPath, "utf8");
  const runtime = readFileSync(join(output, "src", "jayess_window.rs"), "utf8");
  assert.match(rust, /while jayess_timer_dispatch_before\(Some\(now\)\)/);
  assert.match(runtime, /jayess_window_timer_timeout/);
  assert.match(runtime, /jayess_window_dispatch_timers/);
  assert.equal(existsSync(join(output, "target")), false);
});
