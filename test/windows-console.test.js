import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageLibrary } from "../custom-test/standalone-compiler/stage-library.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const source = "export function answer() { return 42; } function main() { return answer(); }";
const guiAttribute = '#![cfg_attr(windows, windows_subsystem = "windows")]';
const hideConsole = '{"jayess":{"console":false}}';

function usesGuiSubsystem(entryPath) {
  return readFileSync(entryPath, "utf8").split(/\r?\n/u).includes(guiAttribute);
}

function windowsSubsystem(executable) {
  const bytes = readFileSync(executable);
  const header = bytes.readUInt32LE(0x3c);
  assert.equal(bytes.toString("ascii", header, header + 4), "PE\0\0");
  const optionalHeader = header + 24;
  return bytes.readUInt16LE(optionalHeader + 68);
}

test("console setting applies to executable Rust output and accepts a direct override", (t) => {
  const { entry, output, write } = fixture(t, source);
  const work = dirname(output);
  assert.equal(usesGuiSubsystem(transpileFile(entry, join(work, "default")).entryPath), false);

  write("package.json", hideConsole);
  assert.equal(usesGuiSubsystem(transpileFile(entry, output).entryPath), true);
  assert.equal(existsSync(join(output, "target")), false);
  const override = transpileFile(entry, join(work, "override"), { console: true });
  assert.equal(usesGuiSubsystem(override.entryPath), false);

  const library = transpileFile(entry, join(work, "library"), { projectKind: "shared-library" });
  assert.equal(basename(library.entryPath), "lib.rs");
  assert.equal(usesGuiSubsystem(library.entryPath), false);

  const rejected = join(work, "rejected");
  assert.throws(() => transpileFile(entry, rejected, { console: null }), /console must be a boolean/u);
  assert.equal(existsSync(rejected), false);
});

test("both compiler paths build the selected Windows executable subsystem", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const entry = write("app/main.js", source);
  write("app/package.json", hideConsole);
  const gui = await compileFile(entry, output);
  assert.equal(usesGuiSubsystem(gui.entryPath), true);

  stageLibrary(work);
  const driver = write("driver.js", readFileSync(new URL("../custom-test/standalone-project-options/src/driver.js", import.meta.url)));
  const { executablePath: compiler } = await compileFile(driver, join(work, "compiler"));
  const standaloneOutput = join(work, "standalone-native");
  const nativeGui = buildStandaloneProbe(compiler, entry, join(work, "standalone-rust"), standaloneOutput);
  assert.equal(usesGuiSubsystem(join(standaloneOutput, "src", "main.rs")), true);

  const override = runStandalone(compiler, [entry, join(work, "override"), "", '{"console":true}'], 0);
  assert.equal(usesGuiSubsystem(override), false);
  const rejected = join(work, "rejected");
  assert.match(runStandalone(compiler, [entry, rejected, "", '{"console":null}'], 1), /console must be a boolean/u);
  assert.equal(existsSync(rejected), false);

  if (process.platform === "win32") {
    assert.equal(windowsSubsystem(compiler), 3);
    assert.equal(windowsSubsystem(gui.executablePath), 2);
    assert.equal(windowsSubsystem(nativeGui), 2);
  }
});
