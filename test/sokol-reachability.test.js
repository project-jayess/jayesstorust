import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("a Sokol window import uses window support without the accelerated backend", (t) => {
  const { entry, output } = fixture(t, `
    import { createCanvas, createWindow, closeWindow } from "jayess:sokol";
    function main() {
      closeWindow(createWindow({ title: "Window only", width: 80, height: 60 }));
      return 42;
    }
  `);
  const { entryPath, manifestPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  const manifest = readFileSync(manifestPath, "utf8");
  assert.match(rust, /fn jayess_window_dispatch_timers\(/u);
  assert.match(rust, /jayess_window::close\(/u);
  assert.match(manifest, /package = "winit"/u);
  assert.doesNotMatch(manifest, /d3d|jayess_windows_d3d/u);
  assert.equal(existsSync(join(dirname(entryPath), "jayess_skia_gpu.rs")), false);
  assert.equal(existsSync(join(output, "target")), false);
});

test("Sokol off-screen operations select only canvas dependencies", (t) => {
  const { entry, output } = fixture(t, `
    import { createCanvas, backend } from "jayess:sokol";
    function main() { return backend(createCanvas(4, 4, "software")) === "software" ? 42 : 1; }
  `);
  const { entryPath, manifestPath } = transpileFile(entry, output);
  const manifest = readFileSync(manifestPath, "utf8");
  assert.match(manifest, /skia-safe/u);
  assert.doesNotMatch(manifest, /winit|softbuffer/u);
  assert.equal(existsSync(join(dirname(entryPath), "jayess_window.rs")), false);
  assert.equal(existsSync(join(dirname(entryPath), "jayess_skia_gpu.rs")), true);
});
