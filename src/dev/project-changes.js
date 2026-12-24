import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { containsDirectory } from "./watch-options.js";

const ignored = new Set([".git", "node_modules", "target", "temp", "out", "dist", "rust"]);

export function projectSnapshot(root, { include = [], exclude = [] } = {}) {
  const files = [];
  function visit(directory) {
    if (exclude.some((path) => containsDirectory(path, directory))) return;
    const watchesFiles = include.length === 0 || include.some((path) => containsDirectory(path, directory));
    if (!watchesFiles && !include.some((path) => containsDirectory(directory, path))) return;

    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory() && !ignored.has(entry.name)) visit(path);
      if (watchesFiles && entry.isFile()) {
        const stat = statSync(path, { bigint: true, throwIfNoEntry: false });
        if (stat) files.push([`${path}`, String(stat.mtimeNs), String(stat.size)]);
      }
    }
  }
  visit(root);
  return JSON.stringify(files.sort(([left], [right]) => left.localeCompare(right)));
}
