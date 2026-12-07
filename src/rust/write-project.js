import {
  closeSync, mkdirSync, openSync, readdirSync, realpathSync,
  rmdirSync, unlinkSync, writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { cargoManifest } from "./cargo-manifest.js";

export function writeProject(targetDirname, project) {
  const { entryFile, sources, header, assets = [] } = project;
  const manifest = cargoManifest(project);
  mkdirSync(targetDirname, { recursive: true });
  const output = realpathSync(targetDirname);
  if (readdirSync(output).length !== 0) throw new Error(`Output directory must be empty: ${output}`);

  const sourceDirectory = join(output, "src");
  const manifestPath = join(output, "Cargo.toml");
  const entryPath = join(sourceDirectory, entryFile);
  const headerPath = header === undefined ? undefined : join(output, "jayess.h");
  mkdirSync(sourceDirectory);
  const createdFiles = [];
  try {
    for (const [filename, rust] of sources) writeNewFile(join(sourceDirectory, filename), rust);
    for (const [filename, bytes] of assets) writeNewFile(join(sourceDirectory, filename), bytes);
    writeNewFile(manifestPath, manifest);
    if (headerPath) writeNewFile(headerPath, header);
  } catch (error) {
    for (const path of createdFiles) unlinkSync(path);
    rmdirSync(sourceDirectory);
    throw error;
  }
  return { manifestPath, entryPath, ...(headerPath ? { headerPath } : {}) };

  function writeNewFile(path, content) {
    const fd = openSync(path, "wx");
    createdFiles.push(path);
    try {
      writeFileSync(fd, content);
    } finally {
      closeSync(fd);
    }
  }
}
