import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "../src/index.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("native media emits decoder dependencies without a renderer", (t) => {
  const { entry, output } = fixture(t, `
    import { supported, openVideo, close } from "jayess:media";
    function main() {
      if (supported()) { close(openVideo("example.mp4")); }
      return 42;
    }
  `);
  const { manifestPath } = transpileFile(entry, output);
  const manifest = readFileSync(manifestPath, "utf8");
  assert.equal(manifest.match(/^jayess_windows = /gmu)?.length, 1);
  assert.match(manifest, /Win32_Media_MediaFoundation/u);
  assert.match(manifest, /resolver = "3"/u);
  assert.match(manifest, /gst_app = .*package = "gstreamer-app"/u);
  assert.doesNotMatch(manifest, /skia|sokol|winit|webview|wry/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native media changes playback settings and preserves playing and paused state", {
  skip: !cargoAvailable || !["win32", "linux"].includes(process.platform),
}, async (t) => {
  const source = new URL("./fixtures/native-media.js", import.meta.url);
  const media = new URL("./fixtures/media/", import.meta.url);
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
