import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { once } from "node:events";
import { join, resolve } from "node:path";
import { buildProject } from "../api/compile-file.js";
import { generateProject } from "../api/transpile-file.js";
import { artifactFilename } from "../api/versioned-artifact.js";
import { projectSnapshot } from "./project-changes.js";
import { resolveWatchOptions } from "./watch-options.js";

export function watchProject(entry, root, { watch } = {}) {
  root = resolve(root);
  entry = resolve(entry);
  const watchOptions = resolveWatchOptions(entry, root, watch);
  const scratch = resolve("temp");
  mkdirSync(scratch, { recursive: true });
  const session = mkdtempSync(join(scratch, "dev-"));
  const target = join(session, "target");
  let snapshot = projectSnapshot(root, watchOptions);
  let pending = true;
  let building = false;
  let stopped = false;
  let child;

  const timer = setInterval(() => {
    try {
      const current = projectSnapshot(root, watchOptions);
      if (current !== snapshot) {
        snapshot = current;
        pending = true;
      }
    } catch (error) {
      if (error.code !== "ENOENT") console.error(error.message);
    }
    void rebuild();
  }, 350);
  void rebuild();
  return async function stop() {
    stopped = true;
    clearInterval(timer);
    await stopProgram();
  };

  async function rebuild() {
    if (building || !pending || stopped) return;
    building = true;
    pending = false;
    try {
      console.log("[jayess] Building");
      const output = mkdtempSync(join(session, "revision-"));
      const { project, version, cef, appName } = generateProject(entry, output);
      const { executablePath } = await buildProject(project, cef ? join(output, "target") : target, false,
        { cef, version: cef ? version : "", appName });
      if (pending || stopped) return;
      const executable = cef ? executablePath : join(output, artifactFilename(executablePath, version));
      if (!cef) copyFileSync(executablePath, executable);
      await stopProgram();
      if (stopped) return;
      child = spawn(executable, [], { cwd: root, stdio: "inherit" });
      child.once("error", (error) => console.error(`[jayess] ${error.message}`));
      child.once("exit", (code, signal) => console.log(`[jayess] Exited (${signal ?? code})`));
      console.log("[jayess] Running");
    } catch (error) {
      console.error(`[jayess] ${error.message}`);
    } finally {
      building = false;
    }
  }

  async function stopProgram() {
    const running = child;
    child = undefined;
    if (!running?.pid || running.exitCode !== null || running.signalCode !== null) return;
    const exited = once(running, "exit");
    running.kill();
    await exited;
  }
}
