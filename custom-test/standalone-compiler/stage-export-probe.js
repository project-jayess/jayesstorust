import { copyFileSync, cpSync } from "node:fs";
import { join } from "node:path";

const probe = new URL("../npm-package-exports/", import.meta.url);

export function stageExportProbe(root) {
  cpSync(new URL("package/", probe), join(root, "node_modules", "@jayess-probe", "scores"), { recursive: true });
  const entry = join(root, "package-exports.js");
  copyFileSync(new URL("src/main.js", probe), entry);
  return entry;
}
