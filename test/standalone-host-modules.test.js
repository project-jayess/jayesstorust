import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone process, system, OS, and query-string modules use native behavior", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  function build(name) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    return buildStandaloneProbe(compiler, entry, join(work, name + "-rust"), join(work, name + "-native"));
  }

  const processProbe = build("process-metadata");
  assert.equal(runStandalone(processProbe, ["probe"], 42, { ...process.env, JAYESS_PROCESS_PROBE: "ready" }), "42");
  assert.equal(runStandalone(processProbe, [], 42, { JAYESS_PROCESS_PROBE: "" }), "42");
  assert.equal(runStandalone(processProbe, [], 42, {}), "42");

  const system = build("system");
  assert.equal(runStandalone(system, [], 42), "42");
  assert.equal(runStandalone(system, ["fallback"], 7), "");
  assert.equal(runStandalone(system, ["immediate"], 9), "");
  assert.match(runStandalone(system, ["exception"], 1), /probe exception/u);

  const os = build("os");
  const host = { win32: "windows", darwin: "darwin", linux: "linux", freebsd: "freebsd" }[process.platform];
  const arch = { x64: "x64", ia32: "x86", arm64: "arm64", arm: "arm" }[process.arch] ?? "unknown";
  for (const [mode, home, hostname] of [["configured", "jayess-home", "jayess-host"], ["missing", "", ""]]) {
    const env = { ...process.env, JAYESS_OS_PROBE: mode, USERPROFILE: "", HOME: home, HOSTNAME: "", COMPUTERNAME: hostname };
    const [platform, cpu, answer] = runStandalone(os, [], 42, env).split(/\r?\n/u);
    if (host) assert.equal(platform, host);
    else assert.match(platform, /^(unix|unknown)$/u);
    assert.equal(cpu, arch);
    assert.equal(answer, "42");
  }
  assert.equal(runStandalone(build("querystring"), [], 42), "42");
});
