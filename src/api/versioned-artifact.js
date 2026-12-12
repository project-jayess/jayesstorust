import { constants, copyFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, parse } from "node:path";
import { isInside } from "../modules/source-file.js";

export function artifactFilename(path, version) {
  if (!version) return basename(path);
  const { name, ext } = parse(path);
  return `${name}-${version}${ext}`;
}

export function copyVersionedArtifact(path, root, version) {
  if (!version) return path;
  const source = realpathSync(path);
  if (!isInside(root, source)) throw new Error("Cargo artifact is outside the output directory");
  const destination = join(dirname(source), artifactFilename(path, version));
  copyFileSync(source, destination, constants.COPYFILE_EXCL);
  return destination;
}
