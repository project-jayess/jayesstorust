import { copyFileSync, cpSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

export function stageControls(directory) {
  const packages = join(directory, "node_modules", "@jayess");
  mkdirSync(packages, { recursive: true });
  cpSync(new URL("../../packages/gui/", import.meta.url), join(packages, "gui"), { recursive: true });
}

export function stageGuiProbe(root, source, shared = []) {
  const target = join(root, "src");
  cpSync(source, target, { recursive: true });
  for (const file of shared) copyFileSync(file, join(target, basename(fileURLToPath(file))));
  stageControls(root);
  return join(target, "main.js");
}
