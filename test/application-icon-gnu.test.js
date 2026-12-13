import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";
import { windowsIconSizes } from "./helpers/pe-icon.js";
import { buildIconScript, runIconCommand } from "./helpers/icon-builder.js";

const available = ["cargo", "clang", "ld.lld"].every((tool) => spawnSync(tool, ["--version"]).status === 0);

function iconFixture() {
  const png = readFileSync(new URL("../custom-test/application-icon/assets/app.png", import.meta.url));
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header[6] = png.readUInt32BE(16) % 256;
  header[7] = png.readUInt32BE(20) % 256;
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(header.length, 18);
  return Buffer.concat([header, png]);
}

test("the generated builder emits an icon object that links in GNU Windows mode", { skip: !available }, (t) => {
  const { entry, output, write } = fixture(t, "function main() { return 42; }");
  const icon = iconFixture();
  write("package.json", '{"jayess":{"icon":"app.ico"}}');
  write("app.ico", icon);
  const stub = write("stub.c", "int mainCRTStartup(void) { return 42; }");
  const project = transpileFile(entry, output);
  const { script } = buildIconScript(project);
  const artifact = runIconCommand(script, [], {
    cwd: output,
    env: {
      ...process.env, OUT_DIR: output,
      CARGO_CFG_TARGET_OS: "windows", CARGO_CFG_TARGET_ENV: "gnu", CARGO_CFG_TARGET_ARCH: "x86_64",
    },
  });
  const object = join(output, "jayess_app_icon.o");
  assert.ok(artifact.includes("cargo:rustc-link-arg-bins=" + object));

  const executable = join(output, "sample.exe");
  runIconCommand("clang", ["--target=x86_64-w64-windows-gnu", "-fuse-ld=lld", "-nostdlib",
    "-Wl,-e,mainCRTStartup", stub, object, "-o", executable]);
  assert.deepEqual(windowsIconSizes(readFileSync(executable)), [icon[6] || 256]);
});
