import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { writeDesktopArtifact } from "../src/api/desktop-artifact.js";
import { desktopEntry } from "../src/api/linux-desktop-entry.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildIconScript, runIconCommand } from "./helpers/icon-builder.js";

const pngHeader = Buffer.from("89504e470d0a1a0a", "hex");
function pngSize(bytes, size) {
  assert.deepEqual(bytes.subarray(0, 8), pngHeader);
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}

test("the generated icon builder creates Linux launcher and macOS bundle resources", { skip: !cargoAvailable }, (t) => {
  const { entry, output, write } = fixture(t, "function main() { return 42; }");
  write("package.json", '{"name":"@demo/viewer","version":"1.2.3","jayess":{"icon":"app.jpg"}}');
  write("app.jpg", readFileSync(new URL("fixtures/application-icon.jpg", import.meta.url)));
  const emitted = transpileFile(entry, output);
  assert.equal(existsSync(join(output, "target")), false);
  const built = buildIconScript(emitted);
  const executable = join(output, "viewer-1.2.3");
  copyFileSync(built.executable, executable);
  function packageFor(os) {
    const icons = join(output, os);
    mkdirSync(icons);
    runIconCommand(built.script, [], { cwd: output, env: { ...process.env, OUT_DIR: icons, CARGO_CFG_TARGET_OS: os } });
    return writeDesktopArtifact(output, executable, icons, "@demo/viewer");
  }

  const linux = packageFor("linux");
  pngSize(readFileSync(linux.iconPath), 256);
  assert.equal(basename(linux.desktopPath), "viewer-1.2.3.desktop");
  assert.equal(readFileSync(linux.desktopPath, "utf8"), desktopEntry("@demo/viewer", executable, linux.iconPath));

  const mac = packageFor("macos");
  assert.equal(basename(mac.bundlePath), "viewer-1.2.3.app");
  const binary = join(mac.bundlePath, "Contents", "MacOS", basename(executable));
  assert.deepEqual(readFileSync(binary), readFileSync(executable));
  const plist = readFileSync(join(mac.bundlePath, "Contents", "Info.plist"), "utf8");
  assert.match(plist, /<key>CFBundleIconFile<\/key><string>AppIcon\.icns<\/string>/u);
  assert.match(plist, /<key>CFBundleExecutable<\/key><string>viewer-1\.2\.3<\/string>/u);
  const bytes = readFileSync(mac.iconPath);
  assert.equal(bytes.toString("ascii", 0, 4), "icns");
  assert.equal(bytes.readUInt32BE(4), bytes.length);
  let start = 8;
  for (const [tag, size] of [["icp4", 16], ["icp5", 32], ["icp6", 64], ["ic07", 128],
    ["ic08", 256], ["ic09", 512], ["ic10", 1024]]) {
    assert.equal(bytes.toString("ascii", start, start + 4), tag);
    const end = start + bytes.readUInt32BE(start + 4);
    pngSize(bytes.subarray(start + 8, end), size);
    start = end;
  }
  assert.equal(start, bytes.length);
});

test("Linux launcher quotes the executable and escapes entry fields", () => {
  const entry = desktopEntry("Sample\nApp", '/tmp/a=b & "c"/100%/app', "/tmp/icons/app.png");
  assert.match(entry, /^Name=Sample\\nApp$/mu);
  assert.equal(entry.split("\n").find((line) => line.startsWith("Exec=")),
    String.raw`Exec=/bin/sh -c "exec \\"\\$1\\"" jayess "/tmp/a=b & \\"c\\"/100%%/app"`);
});

test("compileFile returns the native desktop artifact alongside the versioned executable", {
  skip: !cargoAvailable || !["linux", "darwin"].includes(process.platform),
}, async (t) => {
  const { entry, output, write } = fixture(t, "function main() { return 42; }");
  write("package.json", '{"name":"viewer","version":"1.2.3","jayess":{"icon":"app.jpg"}}');
  write("app.jpg", readFileSync(new URL("fixtures/application-icon.jpg", import.meta.url)));
  const built = await compileFile(entry, output);
  assert.match(basename(built.executablePath), /-1\.2\.3$/u);
  const packaged = process.platform === "darwin" ? built.bundlePath : built.desktopPath;
  assert.ok(packaged && existsSync(packaged));
  assert.ok(built.iconPath && existsSync(built.iconPath));
});
