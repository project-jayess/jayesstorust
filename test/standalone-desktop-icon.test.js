import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile } from "jayesstorust";
import { desktopEntry } from "../src/api/linux-desktop-entry.js";
import { appInfo } from "../src/api/mac-app-info.js";
import { prepareDesktopIcon, stageDesktopIcon } from "../custom-test/standalone-desktop-icon/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("standalone desktop assembly preserves icon and executable bytes without replacing output", {
  skip: !cargoAvailable,
}, async (t) => {
  const { output } = fixture(t, "");
  const root = dirname(output);
  const entry = stageDesktopIcon(join(root, "src"));
  const { executablePath } = await compileFile(entry, output);
  for (const target of ["linux", "mac"]) {
    const where = join(root, `${target} icon with spaces %=`);
    const { executable, icon } = prepareDesktopIcon(where, target);
    const launch = () => spawnSync(executablePath, [where], { encoding: "utf8", timeout: 10000 });
    const result = launch();
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr);
    const [artifact, resource] = result.stdout.trim().split(/\r?\n/u);
    assert.deepEqual(readFileSync(resource), readFileSync(icon));
    if (target === "linux") {
      assert.equal(basename(artifact), "viewer-1.2.3.desktop");
      const program = join(dirname(dirname(resource)), basename(executable));
      assert.equal(readFileSync(artifact, "utf8"), desktopEntry("@demo/viewer", program, resource));
      if (process.platform !== "win32") assert.ok(statSync(artifact).mode & 0o100);
    } else {
      const contents = join(artifact, "Contents");
      const binary = join(contents, "MacOS", basename(executable));
      const info = join(contents, "Info.plist");
      assert.equal(basename(artifact), "viewer-1.2.3.app");
      assert.deepEqual(readFileSync(binary), readFileSync(executable));
      assert.equal(readFileSync(info, "utf8"), appInfo("@demo/viewer", basename(executable), "AppIcon.icns"));
      if (process.platform !== "win32") assert.ok(statSync(binary).mode & 0o100);
    }
    assert.notEqual(launch().status, 42);
    assert.deepEqual(readFileSync(resource), readFileSync(icon));
  }
});
