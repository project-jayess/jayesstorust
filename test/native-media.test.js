import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "../src/index.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("media and Skia GPU generation share one Windows dependency without pulling a browser", (t) => {
  const { entry, output } = fixture(t, `
    import { supported, openVideo, close } from "jayess:media";
    import { createCanvas } from "jayess:gpu";
    import { width } from "jayess:canvas";
    function main() {
      const surface = createCanvas(8, 8);
      if (supported()) { close(openVideo("example.mp4")); }
      return width(surface);
    }
  `);
  const { manifestPath } = transpileFile(entry, output);
  const manifest = readFileSync(manifestPath, "utf8");
  assert.equal(manifest.match(/^jayess_windows = /gmu)?.length, 1);
  assert.match(manifest, /jayess_windows = .*Win32_(Media_MediaFoundation|Graphics_Direct3D12)/u);
  assert.match(manifest, /Win32_Media_MediaFoundation/u);
  assert.match(manifest, /Win32_Graphics_Direct3D12/u);
  assert.match(manifest, /resolver = "3"/u);
  assert.match(manifest, /gst_app = .*package = "gstreamer-app"/u);
  assert.doesNotMatch(manifest, /webview|wry/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native media opens local files and releases closed players", {
  skip: !cargoAvailable || !["win32", "linux"].includes(process.platform),
}, async (t) => {
  const source = new URL("./fixtures/native-media.js", import.meta.url);
  const media = new URL("../custom-test/skia-gui-full-test/src/media/", import.meta.url);
  const { entry, output, write } = fixture(t, readFileSync(source, "utf8"));
  const video = write("clip #1.mp4", "");
  const audio = write("tone #1.wav", "");
  copyFileSync(new URL("video.mp4", media), video);
  copyFileSync(new URL("audio.wav", media), audio);
  const built = await compileFile(entry, output);
  const result = spawnSync(built.executablePath, [video, audio], { encoding: "utf8", timeout: 15000 });
  assert.ifError(result.error);
  assert.equal(result.status, 42, result.stderr);
});
