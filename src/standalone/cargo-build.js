import { join as textJoin, mutable, push } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { asString, items, kind, parse, get } from "jayess:json";
import { join, parse as parsePath } from "jayess:path";
import { endsWith, split, startsWith } from "jayess:string";
import { runSync } from "jayess:subprocess";
import { copySync } from "jayess:stream";
import { platform } from "jayess:os";
import { stringField } from "./json-fields.js";
import { inside } from "./source-path.js";
import { externalPath } from "./external-path.js";
import { cefBundleBinary, cefLauncherFile } from "../rust/cef-build.js";
import { stageCefMacBundle } from "./cef-macos-artifact.js";

function libraryArtifact(message, target) {
  const types = get(target, "crate_types");
  if (types === null || kind(types) !== "array") { return null; }
  for (const type of items(types)) {
    if (asString(type) === "cdylib") {
      const files = get(message, "filenames");
      if (files === null || kind(files) !== "array") { return null; }
      for (const file of items(files)) {
        const path = asString(file) ?? "";
        if (endsWith(path, ".dll") || endsWith(path, ".so") || endsWith(path, ".dylib")) { return path; }
      }
    }
  }
  return null;
}

function artifactPath(messages, entryPath, library) {
  for (const line of split(messages, "\n")) {
    if (startsWith(line, "{")) {
      const message = parse(line);
      if (stringField(message, "reason") === "compiler-artifact") {
        const target = get(message, "target");
        if (target !== null) {
          const source = stringField(target, "src_path");
          const artifact = library ? libraryArtifact(message, target) : stringField(message, "executable");
          if (artifact !== null && source !== null && statSync(source).isFile && realPathSync(source) === entryPath) {
            return { artifact, packageId: stringField(message, "package_id") ?? "" };
          }
        }
      }
    }
  }
  throw library ? "Cargo completed without reporting a Jayess shared library" : "Cargo completed without reporting a Jayess executable";
}

function buildScriptOutput(messages, packageId) {
  if (packageId === "") { return ""; }
  for (const line of split(messages, "\n")) {
    if (startsWith(line, "{")) {
      const message = parse(line);
      if (stringField(message, "reason") === "build-script-executed" && stringField(message, "package_id") === packageId) {
        return stringField(message, "out_dir") ?? "";
      }
    }
  }
  return "";
}

function versioned(built, root, version) {
  if (!statSync(built).isFile) { throw "Cargo reported a missing artifact"; }
  const filename = realPathSync(built);
  if (!inside(root, filename)) { throw "Cargo artifact is outside the output directory"; }
  if (version === "") { return filename; }
  const path = parsePath(filename);
  const artifact = join(path.dir, textJoin([path.name, "-", version, path.ext], ""));
  copySync(filename, artifact, true);
  return artifact;
}

function stageCefExecutable(client, root, scriptOutput) {
  if (scriptOutput === "") { throw "Cargo did not report the CEF bootstrap output directory"; }
  const launcher = realPathSync(join(scriptOutput, cefLauncherFile));
  if (!inside(root, launcher) || !statSync(launcher).isFile) { throw "Invalid CEF bootstrap output"; }
  const path = parsePath(client);
  const executable = join(path.dir, textJoin([path.name, ".exe"], ""));
  copySync(launcher, executable, true);
  return executable;
}

export function buildArtifact(project, root, version, icon, library, cef, name) {
  const target = join(externalPath(root), "target");
  const bootstrap = cef && platform() === "windows";
  const macBundle = cef && platform() === "darwin";
  const options = mutable(["build", "--manifest-path", externalPath(project.manifestPath),
    "--target-dir", target, "--message-format=json-render-diagnostics"]);
  if (bootstrap) { push(options, "--lib"); }
  else if (cef) { push(options, "--bin"); push(options, "jayess_program"); }
  if (macBundle) { push(options, "--bin"); push(options, cefBundleBinary); }
  const output = runSync("cargo", options);
  if (output.exitCode !== 0) { throw textJoin(["Cargo build failed\n", output.stderr], ""); }
  const found = artifactPath(output.stdout, project.entryPath, library || bootstrap);
  const scriptOutput = icon || bootstrap || macBundle ? buildScriptOutput(output.stdout, found.packageId) : "";
  if (macBundle) { return stageCefMacBundle(root, found.artifact, scriptOutput, version, name); }
  const artifact = versioned(found.artifact, root, version);
  return { path: bootstrap ? stageCefExecutable(artifact, root, scriptOutput) : artifact,
    iconDirectory: icon ? scriptOutput : "", bundlePath: "", iconPath: "" };
}
