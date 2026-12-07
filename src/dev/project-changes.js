import { readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const ignored = new Set([".git", "node_modules", "target", "temp", "out", "dist", "rust"]);
const extensions = new Set([".js", ".mjs", ".jsx", ".jayess", ".rs", ".toml", ".lock", ".json", ".xml"]);

export function projectSnapshot(root) {
  const files = [];
  function visit(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory() && !ignored.has(entry.name)) visit(path);
      if (entry.isFile() && extensions.has(extname(entry.name).toLowerCase())) {
        const stat = statSync(path, { bigint: true, throwIfNoEntry: false });
        if (stat) files.push([`${path}`, String(stat.mtimeNs), String(stat.size)]);
      }
    }
  }
  visit(root);
  return JSON.stringify(files.sort(([left], [right]) => left.localeCompare(right)));
}
