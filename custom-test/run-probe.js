import { deepStrictEqual, strictEqual } from "node:assert";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile, transpile, transpileFile } from "jayesstorust";

export async function runProbe(moduleUrl, expectedExitCode, {
  project = false, options, args = [], cwd, env, entryName = "main.js", executableName, scratch = false,
  entry = fileURLToPath(new URL(`./src/${entryName}`, moduleUrl)),
} = {}) {
  const outputRoot = fileURLToPath(scratch
    ? new URL("../temp/", import.meta.url)
    : new URL("./rust/", moduleUrl));
  mkdirSync(outputRoot, { recursive: true });
  const output = mkdtempSync(join(outputRoot, "run-"));
  const result = await compileFile(entry, output, options);

  if (project) {
    const sourceOutput = mkdtempSync(join(outputRoot, "source-"));
    const sourceOnly = transpileFile(entry, sourceOutput, options);
    strictEqual(existsSync(join(sourceOutput, "target")), false);
    const sourceDirectory = dirname(sourceOnly.entryPath);
    const compiledDirectory = dirname(result.entryPath);
    const files = readdirSync(sourceDirectory).sort();
    strictEqual(files.join("\n"), readdirSync(compiledDirectory).sort().join("\n"));
    for (const file of files) {
      deepStrictEqual(readFileSync(join(sourceDirectory, file)), readFileSync(join(compiledDirectory, file)));
    }
    strictEqual(readFileSync(sourceOnly.manifestPath, "utf8"), readFileSync(result.manifestPath, "utf8"));
  } else {
    strictEqual(readFileSync(result.entryPath, "utf8"), transpile(readFileSync(entry, "utf8")));
  }
  const run = spawnSync(result.executablePath, args, { cwd, env, stdio: "inherit" });
  if (run.error) throw run.error;
  strictEqual(run.status, expectedExitCode);
  const dist = fileURLToPath(new URL("./dist/", moduleUrl));
  mkdirSync(dist, { recursive: true });
  const executable = join(dist, executableName ?? basename(result.executablePath));
  copyFileSync(result.executablePath, executable);
  console.log(`Generated Rust at ${result.entryPath}`);
  console.log(`Executable at ${executable} (verified exit code ${expectedExitCode}).`);
  if (result.bundlePath) console.log(`macOS app bundle at ${result.bundlePath}`);
  if (result.desktopPath) console.log(`Linux desktop entry at ${result.desktopPath}`);
}
