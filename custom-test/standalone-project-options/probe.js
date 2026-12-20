import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../standalone-compiler/build-consumer.js";

export function run(program, args, status = 0, env) {
  const result = spawnSync(program, args, { encoding: "utf8", timeout: 120_000, env });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return (status === 1 ? result.stderr : result.stdout).trim();
}

export async function prepareOptionsProbe(work) {
  const { executablePath: compiler } = await buildConsumer(work);
  const source = join(work, "driver.js");
  copyFileSync(new URL("src/driver.js", import.meta.url), source);
  const driver = run(compiler, [source, "", join(work, "driver-build")]);
  const fixture = join(work, "sample");
  mkdirSync(fixture, { recursive: true });
  for (const name of ["main.js", "offset.js"]) {
    copyFileSync(new URL("src/" + name, import.meta.url), join(fixture, name));
  }
  const metadata = join(work, "configuration");
  mkdirSync(metadata);
  const packageJson = join(metadata, "package.json");
  writeFileSync(packageJson, JSON.stringify({
    version: "3.4.5", jayess: { filename: "manifest-source.jay", versionedArtifacts: true,
      rustCrates: { score: { path: "missing", functions: { starting_score: 0 } } } },
  }));
  const crate = fileURLToPath(new URL("../standalone-rust-crate/native/", import.meta.url));
  const dependency = join(work, "score");
  cpSync(crate, dependency, { recursive: true });
  const options = { packageJson, versionedArtifacts: false, filename: "caller-source.jay",
    rustCrates: { score: { path: relative(process.cwd(), dependency), packageName: "standalone-numeric-demo",
      functions: { starting_score: 0 } } } };
  return { driver, entry: join(fixture, "main.js"), options };
}
