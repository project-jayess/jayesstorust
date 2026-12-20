import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, readlinkSync, statSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("the generated CEF bundle tool stages a versioned app and preserves framework links", { skip: !cargoAvailable }, (t) => {
  const { entry, output, write } = fixture(t, `
    import { open } from "jayess:cef";
    function main() { open("https://example.org"); return 0; }
  `);
  transpileFile(entry, output);
  assert.equal(existsSync(join(output, "target")), false);
  const tool = join(output, process.platform === "win32" ? "bundle.exe" : "bundle");
  const built = spawnSync("rustc", ["--edition=2021", join(output, "src", "jayess_cef_bundle.rs"), "-o", tool],
    { encoding: "utf8" });
  assert.equal(built.status, 0, built.stderr);

  const project = "generated project";
  const executable = write(`${project}/target/jayess_program`, "application binary");
  chmodSync(executable, 0o755);
  const framework = "distribution/Chromium Embedded Framework.framework";
  const file = "Chromium Embedded Framework";
  const symlinks = process.platform !== "win32";
  const version = symlinks ? `${framework}/Versions/A` : framework;
  write(`${version}/${file}`, "framework binary");
  write(`${version}/Resources/Info.plist`, "framework plist");
  write(`${version}/Libraries/libcef_sandbox.dylib`, "sandbox library");
  const frameworkPath = join(dirname(output), framework);
  if (symlinks) {
    symlinkSync("A", join(frameworkPath, "Versions/Current"));
    for (const name of [file, "Resources", "Libraries"]) {
      symlinkSync(`Versions/Current/${name}`, join(frameworkPath, name));
    }
  }
  const script = dirname(write(`${project}/target/build/jayess_cef_framework.txt`, frameworkPath));
  write(`${project}/target/build/jayess_app_icon.icns`, "icon");
  const run = (artifact = executable, suffix = "2.1.0") =>
    spawnSync(tool, [output, artifact, script, "Viewer & tools", suffix], { encoding: "utf8" });

  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const name = "jayess_program-2.1.0";
  const contents = join(output, `${name}.app`, "Contents");
  assert.equal(readFileSync(join(contents, "MacOS", name), "utf8"), "application binary");
  if (symlinks) assert.equal(statSync(join(contents, "MacOS", name)).mode & 0o777, 0o755);
  const plist = readFileSync(join(contents, "Info.plist"), "utf8");
  assert.match(plist, /Viewer &amp; tools/u);
  assert.match(plist, /CFBundleIconFile<\/key><string>AppIcon\.icns<\/string>/u);
  assert.equal(readFileSync(join(contents, "Resources", "AppIcon.icns"), "utf8"), "icon");

  const frameworks = join(contents, "Frameworks");
  const staged = join(frameworks, `${file}.framework`);
  assert.equal(readFileSync(join(staged, file), "utf8"), "framework binary");
  assert.equal(readFileSync(join(staged, "Libraries/libcef_sandbox.dylib"), "utf8"), "sandbox library");
  if (symlinks) assert.equal(readlinkSync(join(staged, "Versions/Current")), "A");
  for (const role of ["Helper", "Helper (Alerts)", "Helper (GPU)", "Helper (Plugin)", "Helper (Renderer)"]) {
    const helper = `${name} ${role}`;
    const child = join(frameworks, `${helper}.app`, "Contents");
    const info = readFileSync(join(child, "Info.plist"), "utf8");
    assert.ok(info.includes(`<key>CFBundleExecutable</key><string>${helper}</string>`));
    assert.match(info, /LSUIElement<\/key><true\/>/u);
    assert.equal(readFileSync(join(child, "MacOS", helper), "utf8"), "application binary");
  }
  assert.notEqual(run().status, 0);
  assert.equal(readFileSync(join(contents, "Info.plist"), "utf8"), plist);
  assert.match(run(entry, "").stderr, /outside the generated project/u);

  if (symlinks) {
    symlinkSync(entry, join(frameworkPath, "external-link"));
    assert.match(run(executable, "3.0.0").stderr, /link leaves its directory/u);
    assert.equal(existsSync(join(output, "jayess_program-3.0.0.app")), false);
  }
});
