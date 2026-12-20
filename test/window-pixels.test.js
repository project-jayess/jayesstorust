import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("window snapshots convert RGBA bytes and scale pixels independently of the renderer", { skip: !cargoAvailable }, (t) => {
  const { write } = fixture(t, "");
  const manifest = write("Cargo.toml", `[package]
name = "window-pixels-check"
version = "0.0.0"
edition = "2024"

[[test]]
name = "window_pixels"
path = "pixels_test.rs"
`);
  write("pixels_test.rs", readFileSync(new URL("./fixtures/window-pixels.rs", import.meta.url)));
  write("window_pixels.rs", readFileSync(new URL("../src/rust/runtime/window-pixels.rs", import.meta.url)));
  const result = spawnSync("cargo", ["test", "--manifest-path", manifest, "--test", "window_pixels"], {
    encoding: "utf8", timeout: 240000, windowsHide: true,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
