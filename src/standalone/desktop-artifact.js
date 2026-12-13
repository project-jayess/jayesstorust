import { join as textJoin } from "jayess:array";
import { createDirectorySync, realPathSync, statSync, writeNewTextSync } from "jayess:fs";
import { join, parse } from "jayess:path";
import { copySync } from "jayess:stream";
import { appInfo, applicationName, desktopEntry } from "./desktop-text.js";
import { inside } from "./source-path.js";

function buildFile(root, path) {
  const resolved = realPathSync(path);
  if (!inside(root, resolved) || !statSync(resolved).isFile) {
    throw "Desktop artifact input must be a file inside the generated project";
  }
  return resolved;
}

function bundle(root, executable, filename, label, icon) {
  const bundlePath = join(root, textJoin([filename, ".app"], ""));
  const contents = join(bundlePath, "Contents");
  const binaries = join(contents, "MacOS");
  const resources = join(contents, "Resources");
  createDirectorySync(bundlePath);
  createDirectorySync(contents);
  createDirectorySync(binaries);
  createDirectorySync(resources);
  const iconPath = join(resources, "AppIcon.icns");
  copySync(icon, iconPath);
  copySync(executable, join(binaries, filename), true);
  writeNewTextSync(join(contents, "Info.plist"), appInfo(label, filename));
  return { bundlePath, desktopPath: null, iconPath };
}

function launcher(root, executable, filename, label, icon) {
  const directory = join(root, textJoin([filename, "-desktop"], ""));
  createDirectorySync(directory);
  const iconPath = join(directory, "app.png");
  copySync(icon, iconPath);
  const desktopPath = join(directory, textJoin([filename, ".desktop"], ""));
  writeNewTextSync(desktopPath, desktopEntry(label, executable, iconPath), true);
  return { bundlePath: null, desktopPath, iconPath };
}

export function desktopArtifact(root = "", executable = "", iconDirectory = "", name = "") {
  const none = { bundlePath: null, desktopPath: null, iconPath: null };
  if (iconDirectory === "") { return none; }
  const mac = join(iconDirectory, "jayess_app_icon.icns");
  const linux = join(iconDirectory, "jayess_app_icon.png");
  const isMac = statSync(mac).isFile;
  if (!isMac && !statSync(linux).isFile) { return none; }
  const icon = buildFile(root, isMac ? mac : linux);
  const binary = buildFile(root, executable);
  const filename = parse(executable).base;
  const label = applicationName(name, filename);
  return isMac ? bundle(root, binary, filename, label, icon) : launcher(root, binary, filename, label, icon);
}
