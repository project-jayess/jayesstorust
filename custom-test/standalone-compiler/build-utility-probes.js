import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { utilityProbes } from "./utility-probes.js";
import { stageCertificateFixtures } from "./stage-certificate-fixtures.js";

const normalize = (text) => text.trim().replace(/\r\n/gu, "\n");

function run(executable, args, status, cwd, env) {
  const result = spawnSync(executable, args, { cwd, env, encoding: "utf8", timeout: 120000 });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return { stdout: normalize(result.stdout), stderr: normalize(result.stderr) };
}

function installProbe(project, name, program) {
  const dist = join(project, "dist");
  mkdirSync(dist, { recursive: true });
  const extension = process.platform === "win32" ? ".exe" : "";
  const executable = join(dist, `${name.replaceAll("-", "_")}_standalone${extension}`);
  copyFileSync(program, executable);
  return executable;
}

export function buildUtilityProbes(compiler, work, { probes = utilityProbes, install = false, description = "utility" } = {}) {
  if (probes.some((probe) => probe.certificateFixtures)) stageCertificateFixtures(work);
  const emptyPath = join(work, "empty-utility-path");
  mkdirSync(emptyPath, { recursive: true });
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const isolated = { ...process.env, [pathKey]: emptyPath };
  for (const probe of probes) {
    const project = fileURLToPath(new URL(`../${probe.name}/`, import.meta.url));
    const name = probe.label ?? probe.name;
    const entry = join(project, "src", probe.entry ?? "main.js");
    const rust = join(work, `${name}-rust`);
    const native = join(work, `${name}-native`);
    const emitted = run(compiler, [entry, rust], 0, work, isolated).stdout;
    assert.equal(existsSync(join(rust, "target")), false);
    const program = run(compiler, [entry, "", native], 0, work).stdout;
    assert.deepEqual(readFileSync(emitted), readFileSync(join(native, "src", "main.rs")));
    assert.deepEqual(readFileSync(join(rust, "Cargo.toml")), readFileSync(join(native, "Cargo.toml")));
    const result = run(program, probe.args ?? [], probe.status, work, isolated);
    assert.equal(result.stdout, probe.stdout, name);
    assert.equal(result.stderr, probe.stderr ?? "", name);
    console.log(install ? installProbe(project, name, program) : `Standalone ${description} probe ${name} passed.`);
  }
}
