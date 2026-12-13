import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const repository = new URL("../../", import.meta.url);

export function stageLibrary(root) {
  const installed = join(root, "node_modules", "jayesstorust");
  for (const path of ["package.json", "src"]) {
    const destination = join(installed, path);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(new URL(path, repository), destination, { recursive: true });
  }
}
