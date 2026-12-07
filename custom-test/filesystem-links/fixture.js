import { mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export function createLinkWorkspace() {
  const scratch = fileURLToPath(new URL("../../temp/", import.meta.url));
  mkdirSync(scratch, { recursive: true });
  const cwd = mkdtempSync(join(scratch, "filesystem-links-"));
  prepareLinks(cwd);
  return cwd;
}

export function prepareLinks(directory) {
  mkdirSync(join(directory, "target"));
  for (const [name, target] of [["linked", "target"], ["dangling", "missing"]]) {
    if (process.platform === "win32") {
      symlinkSync(join(directory, target), join(directory, name), "junction");
    } else {
      symlinkSync(target, join(directory, name), "dir");
    }
  }
}
