import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits a window project with the Skia presenter and Cargo dependencies", (t) => {
  const source = new URL("../custom-test/skia-window-module/src/", import.meta.url);
  const { entry, output, write } = fixture(t, readFileSync(new URL("smoke.js", source), "utf8"));
  write("scene.js", readFileSync(new URL("scene.js", source), "utf8"));
  const result = transpileFile(entry, output);
  const rust = readFileSync(result.entryPath, "utf8");
  assert.match(rust, /jayess_window::create\([^\n]*\(fields\.1\.clone\(\), fields\.2, fields\.0, fields\.3,\)/u);
  const manifest = readFileSync(result.manifestPath, "utf8");
  for (const dependency of ["winit", "softbuffer", "skia-safe"]) {
    assert.ok(manifest.includes(`package = "${dependency}"`));
  }
  const runtime = readFileSync(join(output, "src", "jayess_window_frame.rs"), "utf8");
  assert.match(runtime, /draw_image_rect/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("keeps window dependencies out of projects that omit window calls", (t) => {
  const { entry, output } = fixture(t, 'import { create } from "jayess:window"; function main() { return 42; }');
  const result = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(result.manifestPath, "utf8"), /winit|softbuffer|skia-safe/u);
  assert.throws(() => transpile('import * as window from "jayess:window";'), /requires transpileFile/u);
});

test("validates window options before writing a project", (t) => {
  const { entry, output } = fixture(t, 'import { create } from "jayess:window"; const window = create({title: "Example", height: 100});');
  assert.throws(() => transpileFile(entry, output), /requires a number 'width' field/u);
  assert.equal(existsSync(output), false);
});
