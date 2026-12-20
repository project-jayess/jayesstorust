import { constants, copyFileSync, realpathSync } from "node:fs";
import { dirname, join, parse } from "node:path";
import { isInside } from "../modules/source-file.js";
import { cefLauncherFile } from "../rust/cef-build.js";
import { copyVersionedArtifact } from "./versioned-artifact.js";

export function stageCefExecutable(clientPath, scriptOutput, targetDirectory, version) {
  if (!scriptOutput) throw new Error("Cargo did not report the CEF bootstrap output directory");
  const root = realpathSync(targetDirectory);
  const launcher = realpathSync(join(scriptOutput, cefLauncherFile));
  const client = realpathSync(clientPath);
  if (!isInside(root, launcher) || !isInside(root, client)) throw new Error("CEF output must be inside the Cargo target directory");
  const dll = copyVersionedArtifact(client, root, version);
  const executable = join(dirname(dll), `${parse(dll).name}.exe`);
  copyFileSync(launcher, executable, constants.COPYFILE_EXCL);
  return executable;
}
