import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("window completions lower to a typed handle without building the app", (t) => {
  const source = readFileSync(new URL("../custom-test/generator-window-completion/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /JayessCompletion::Shaped\([^\n]*nativeWindow/);
  assert.match(rust, /downcast_ref::<crate::jayess_window::WindowHandle>/);
  assert.equal(existsSync(join(output, "target")), false);
});

test("stored window callbacks cannot capture a generator that retains the window", (t) => {
  const { entry, output } = fixture(t, `
    import * as window from "jayess:window";
    import { next } from "jayess:iterator";
    function* finish(view) { return view; }
    function main() {
      const view = window.create({ title: "Cycle", width: 80, height: 40 });
      const iterator = finish(view);
      window.requestFrame(view, (active) => { next(iterator); });
      return 0;
    }
  `);
  assert.throws(() => transpileFile(entry, output), /Stored window callbacks require cycle-safe captures/u);
});
