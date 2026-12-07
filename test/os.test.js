import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/os/src/main.js", import.meta.url), "utf8");

test("OS metadata lowers to Rust target and environment APIs", () => {
  const rust = transpile(source);
  assert.match(rust, /std::env::consts::OS/u);
  assert.match(rust, /std::env::temp_dir\(\)/u);
});

test("native OS metadata respects target names and optional environment values", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const platform = { win32: "windows", darwin: "darwin", linux: "linux", freebsd: "freebsd" }[process.platform];
  const arch = { x64: "x64", ia32: "x86", arm64: "arm64", arm: "arm" }[process.arch] ?? "unknown";
  for (const [mode, home, host] of [["configured", "jayess-home", "jayess-host"], ["missing", "", ""]]) {
    const run = spawnSync(compiled.executablePath, [], {
      encoding: "utf8", timeout: 10000,
      env: { ...process.env, JAYESS_OS_PROBE: mode, USERPROFILE: "", HOME: home, HOSTNAME: "", COMPUTERNAME: host },
    });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    const [actualPlatform, actualArch, result] = run.stdout.trim().split(/\r?\n/u);
    if (platform) assert.equal(actualPlatform, platform);
    else assert.match(actualPlatform, /^(unix|unknown)$/u);
    assert.equal(actualArch, arch);
    assert.equal(result, "42");
  }
});
