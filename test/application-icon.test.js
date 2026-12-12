import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { windowsIconSizes } from "./helpers/pe-icon.js";

const source = "function main() { return 42; }";
const png = readFileSync(new URL("../custom-test/application-icon/assets/app.png", import.meta.url));
const jpg = readFileSync(new URL("fixtures/application-icon.jpg", import.meta.url));
const windowsMsvc = process.platform === "win32" &&
  /^host: .+-windows-msvc\r?$/mu.test(spawnSync("rustc", ["-vV"], { encoding: "utf8" }).stdout ?? "");

function settings(icon) {
  return JSON.stringify({ jayess: { icon } });
}

test("project discovery and the explicit manifest stage their icons during transpilation", (t) => {
  const { entry, output, write } = fixture(t, source);
  write("package.json", '{"jayess":{"icon":"icons/default.PNG"},"jayessApp":{"icon":"unused.png"}}');
  write("icons/default.PNG", png);
  const packageJson = write("another/package.json", settings("images/explicit.jpg"));
  write("another/images/explicit.jpg", jpg);
  const discovered = transpileFile(entry, output);
  const overridden = transpileFile(entry, join(dirname(output), "explicit"), { packageJson });
  assert.deepEqual(readFileSync(join(dirname(discovered.entryPath), "jayess_app_icon.png")), png);
  assert.deepEqual(readFileSync(join(dirname(overridden.entryPath), "jayess_app_icon.jpg")), jpg);
  assert.match(readFileSync(overridden.manifestPath, "utf8"), /jayess_icon_image = .*"jpeg"/u);
  assert.equal(existsSync(join(dirname(overridden.manifestPath), "target")), false);
});

test("the legacy icon setting works alongside a string Jayess source entry", (t) => {
  const { entry, output, write } = fixture(t, source);
  write("package.json", '{"jayess":"./entry.js","jayessApp":{"icon":"app.png"}}');
  write("app.png", png);
  const project = transpileFile(entry, output);
  assert.deepEqual(readFileSync(join(dirname(project.entryPath), "jayess_app_icon.png")), png);
});

test("project icon paths stay within the selected package", (t) => {
  const { entry, output, write } = fixture(t, source);
  const packageJson = write("another/package.json", settings("../icon.png"));
  write("icon.png", png);
  assert.throws(() => transpileFile(entry, output, { packageJson }), /icon escapes the package directory/u);
  assert.equal(existsSync(output), false);
});

test("a Windows MSVC build embeds the JPEG icon from its explicit package", { skip: !cargoAvailable || !windowsMsvc }, async (t) => {
  const { entry, output, write } = fixture(t, source);
  write("package.json", settings("missing.png"));
  const packageJson = write("another/package.json", settings("app.jpg"));
  write("another/app.jpg", jpg);
  const built = await compileFile(entry, output, { packageJson });
  assert.deepEqual(windowsIconSizes(readFileSync(built.executablePath)), [16, 24, 32, 48, 64, 128, 256]);
  const run = spawnSync(built.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});
