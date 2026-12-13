import {
  chmodSync, constants, copyFileSync, existsSync, mkdirSync, realpathSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import { isInside } from "../modules/source-file.js";
import { desktopEntry } from "./linux-desktop-entry.js";
import { appInfo } from "./mac-app-info.js";

function buildFile(root, path) {
  const filename = realpathSync(path);
  if (!isInside(root, filename) || !statSync(filename).isFile()) {
    throw new Error("Desktop artifact input must be a file inside the generated project");
  }
  return filename;
}

export function writeDesktopArtifact(root, executablePath, iconDirectory, name) {
  if (!iconDirectory) return {};
  const macIcon = join(iconDirectory, "jayess_app_icon.icns");
  const linuxIcon = join(iconDirectory, "jayess_app_icon.png");
  const mac = existsSync(macIcon);
  if (!mac && !existsSync(linuxIcon)) return {};
  const icon = buildFile(root, mac ? macIcon : linuxIcon);
  const executable = buildFile(root, executablePath);
  const filename = basename(executablePath);
  const label = name?.trim().replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/gu, "") || filename;
  const directory = join(root, filename + (mac ? ".app" : "-desktop"));
  mkdirSync(directory);
  try {
    return mac ? bundle(directory, label, filename, executable, icon)
      : launcher(directory, label, filename, executable, icon);
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
}

function bundle(bundlePath, label, filename, executable, icon) {
  const contents = join(bundlePath, "Contents");
  const resources = join(contents, "Resources");
  const binaries = join(contents, "MacOS");
  mkdirSync(resources, { recursive: true });
  mkdirSync(binaries);
  const iconPath = join(resources, "AppIcon.icns");
  const binary = join(binaries, filename);
  copyFileSync(icon, iconPath, constants.COPYFILE_EXCL);
  copyFileSync(executable, binary, constants.COPYFILE_EXCL);
  chmodSync(binary, statSync(executable).mode & 0o777);
  writeFileSync(join(contents, "Info.plist"), appInfo(label, filename, basename(iconPath)), { flag: "wx" });
  return { bundlePath, iconPath };
}

function launcher(directory, label, filename, executable, icon) {
  const iconPath = join(directory, "app.png");
  copyFileSync(icon, iconPath, constants.COPYFILE_EXCL);
  const desktopPath = join(directory, filename + ".desktop");
  writeFileSync(desktopPath, desktopEntry(label, executable, iconPath), { flag: "wx", mode: 0o755 });
  return { desktopPath, iconPath };
}
