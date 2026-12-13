import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, extname, join } from "node:path";

export function runIconCommand(command, args, options) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 120000, maxBuffer: 4 * 1024 * 1024, ...options });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

export function buildIconScript(project) {
  const buildSource = join(dirname(project.entryPath), "jayess_native_build.rs");
  const log = runIconCommand("cargo", [
    "build", "--manifest-path", project.manifestPath, "--message-format=json",
    "--target-dir", join(dirname(project.manifestPath), "target"),
  ], { cwd: dirname(project.manifestPath) });
  const messages = log.split(/\r?\n/u).filter((line) => line.startsWith("{")).map((line) => JSON.parse(line));
  const script = messages.find((message) => message.reason === "compiler-artifact" && message.target.src_path === buildSource);
  const program = messages.find((message) => message.reason === "compiler-artifact" && message.target.src_path === project.entryPath);
  const builder = script?.executable ?? script?.filenames.find((path) => {
    const extension = extname(path);
    return extension === ".exe" || extension === "";
  });
  assert.ok(builder);
  assert.ok(program?.executable);
  return { script: builder, executable: program.executable };
}
