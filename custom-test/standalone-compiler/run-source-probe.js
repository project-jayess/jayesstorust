import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "./build-consumer.js";
import { stagePackedLibrary } from "./pack-library.js";

function run(filename, args, status, env) {
  const result = spawnSync(filename, args, { encoding: "utf8", timeout: 120000, env });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return result.stdout.trim();
}

export async function runSourceProbe(location, name, stage, expected = "42",
  { useTemporaryDirectory = false, exitStatus = 42, packed = false, probeArgs = () => [] } = {}) {
  const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
  mkdirSync(temp, { recursive: true });
  const work = mkdtempSync(join(temp, `${name}-`));
  const { executablePath: compiler } = await buildConsumer(work, packed ? stagePackedLibrary : undefined);
  const entry = stage ? stage(work) : fileURLToPath(new URL("src/main.js", location));
  const source = join(work, "rust-only");
  const native = join(work, "native");
  const [emitted, program] = run(compiler, [entry, source, native], 0).split(/\r?\n/u);
  assert.equal(existsSync(join(source, "target")), false);
  assert.deepEqual(readFileSync(emitted), readFileSync(join(native, "src", "main.rs")));
  assert.deepEqual(readFileSync(join(source, "Cargo.toml")), readFileSync(join(native, "Cargo.toml")));
  const env = useTemporaryDirectory ? { ...process.env, TMP: work, TEMP: work, TMPDIR: work } : undefined;
  assert.equal(run(program, probeArgs(work), exitStatus, env).replace(/\r\n/gu, "\n"), expected);
  const dist = fileURLToPath(new URL(`dist/${name}${process.platform === "win32" ? ".exe" : ""}`, location));
  mkdirSync(dirname(dist), { recursive: true });
  copyFileSync(program, dist);
  console.log(`Generated Rust at ${emitted}`);
  console.log(`Executable at ${dist} (verified exit code ${exitStatus}).`);
}
