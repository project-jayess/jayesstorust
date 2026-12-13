import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repository = fileURLToPath(new URL("../../", import.meta.url));

function capture(command, args, cwd) {
  const run = spawnSync(command, args, { cwd, encoding: "utf8", timeout: 120000 });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(run.stderr.trim() || `${command} exited with status ${run.status}`);
  return run.stdout;
}

export function stagePackedLibrary(work) {
  const flags = ["pack", "--ignore-scripts", "--json", "--pack-destination", work];
  const npm = process.env.npm_execpath;
  const output = npm || process.platform === "win32"
    ? capture(process.execPath, [npm ?? join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), ...flags], repository)
    : capture("npm", flags, repository);
  const [{ filename }] = JSON.parse(output);
  if (filename !== basename(filename)) throw new Error("Unexpected npm tarball filename");
  const installed = join(work, "node_modules", "jayesstorust");
  mkdirSync(installed, { recursive: true });
  capture("tar", ["-xzf", join(work, filename), "-C", installed, "--strip-components=1"], repository);
}
