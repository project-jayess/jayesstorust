import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits a typed event batch and its iteration without invoking Cargo", (t) => {
  const source = readFileSync(new URL("../custom-test/window-event-batch/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /jayess_window::poll_events\(/u);
  assert.match(rust, /_jayess_iterable\[index\]\.clone\(\)/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("infers the normalized event type for an inline dispatch callback", (t) => {
  const source = readFileSync(new URL("../custom-test/window-event-dispatch/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /jayess_window_dispatch::dispatch_events\(/u);
  assert.match(rust, /Rc<dyn Fn\(std::rc::Rc<std::cell::RefCell</u);
});

test("specializes a named dispatch callback using its expected event parameter", (t) => {
  const { entry, output } = fixture(t, `
    import * as window from "jayess:window";
    import { print } from "jayess:console";
    function onEvent(event) { print(event.type); }
    function main() {
      const view = window.create({ title: "Typed callback", width: 32, height: 32 });
      window.dispatchEvents(view, onEvent);
      return 0;
    }
  `);
  const { entryPath } = transpileFile(entry, output);
  assert.match(readFileSync(entryPath, "utf8"), /_value\(\)/u);
});
