import { execFile } from "node:child_process";
import { realpathSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { promisify } from "node:util";
import { generateProject } from "./transpile-file.js";
import { copyVersionedArtifact } from "./versioned-artifact.js";
import { stageCefExecutable } from "./cef-artifact.js";
import { stageCefMacBundle } from "./cef-macos-artifact.js";
import { cefBundleBinary } from "../rust/cef-build.js";
import { writeDesktopArtifact } from "./desktop-artifact.js";
import { cargoErrorMessage } from "./cargo-error.js";
import { fetchCargoSource } from "./fetch-cargo-source.js";
import { MissingRegistrySource, registrySourceKey, registrySourcesOption } from "../modules/registry-source.js";

const execute = promisify(execFile);

export async function compileFile(entryFilename, targetDirname, options) {
  const registrySources = new Map();
  let generated;
  while (!generated) {
    try {
      generated = generateProject(entryFilename, targetDirname, { ...options, [registrySourcesOption]: registrySources });
    } catch (error) {
      const missing = error.cause;
      if (!(missing instanceof MissingRegistrySource)) throw error;
      const key = registrySourceKey(missing.packageName, missing.location.version);
      if (registrySources.has(key)) throw error;
      registrySources.set(key, await fetchCargoSource(targetDirname, missing));
    }
  }
  const { project, version, appName, cef } = generated;
  const root = dirname(project.manifestPath);
  const { buildScriptOutput, ...built } = await buildProject(project, join(root, "target"), project.headerPath !== undefined,
    { cef, version, appName });
  const artifact = built.libraryPath ? "libraryPath" : "executablePath";
  const path = built[artifact];
  const desktop = appName === undefined || built.bundlePath ? {} : writeDesktopArtifact(root, path, buildScriptOutput, appName);
  return { ...built, [artifact]: path, ...desktop };
}

export async function buildProject(project, targetDirname, sharedLibrary = false, { cef = false, version = "", appName } = {}) {
  if (!sharedLibrary && basename(project.entryPath) !== "main.rs") {
    throw new Error("A top-level 'function main()' is required to compile an executable");
  }
  const cwd = dirname(project.manifestPath);
  const bootstrap = cef && process.platform === "win32";
  const macBundle = cef && process.platform === "darwin";
  const args = [
    "build", "--manifest-path", project.manifestPath,
    "--target-dir", targetDirname, "--message-format=json-render-diagnostics",
  ];
  if (cef) args.push(...(bootstrap ? ["--lib"] : ["--bin", "jayess_program"]));
  if (macBundle) args.push("--bin", cefBundleBinary);

  let output;
  try {
    output = await execute("cargo", args, { cwd, maxBuffer: 4 * 1024 * 1024 });
  } catch (error) {
    throw new Error(cargoErrorMessage(error), { cause: error });
  }

  const root = realpathSync(targetDirname);
  const buildScripts = new Map();
  for (const line of output.stdout.trim().split(/\r?\n/u)) {
    if (!line.startsWith("{")) continue;
    const message = JSON.parse(line);
    if (message.reason === "build-script-executed") buildScripts.set(message.package_id, message.out_dir);
    if (message.reason !== "compiler-artifact" || message.target.src_path !== project.entryPath) continue;
    const buildScriptOutput = buildScripts.get(message.package_id);
    if (message.executable) {
      if (macBundle) {
        return { ...project, ...await stageCefMacBundle(cwd, message.executable, buildScriptOutput, version, appName) };
      }
      return { ...project, executablePath: copyVersionedArtifact(message.executable, root, version), buildScriptOutput };
    }
    if ((sharedLibrary || bootstrap) && message.target.crate_types.includes("cdylib")) {
      const libraryPath = message.filenames.find((filename) => /\.(?:dll|dylib|so)$/u.test(filename));
      if (libraryPath && bootstrap) {
        return { ...project, executablePath: stageCefExecutable(libraryPath, buildScriptOutput, targetDirname, version), buildScriptOutput };
      }
      if (libraryPath) return { ...project, libraryPath: copyVersionedArtifact(libraryPath, root, version) };
    }
  }
  throw new Error(`Cargo completed without reporting a Jayess ${sharedLibrary ? "shared library" : "executable"}`);
}
