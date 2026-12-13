import { realPathSync, statSync } from "jayess:fs";
import { dirname, extname } from "jayess:path";
import { join } from "jayess:array";

export function sourceFile(path = "") {
  const extension = extname(path);
  for (const supported of [".js", ".jayess", ".mjs"]) {
    if (extension === "" || extension === supported) {
      const candidate = extension === "" ? join([path, supported], "") : path;
      if (statSync(candidate).isFile) { return realPathSync(candidate); }
    }
  }
  return "";
}

export function inside(root, path) {
  var current = path;
  var parent = dirname(current);
  while (current !== root && parent !== current) {
    current = parent;
    parent = dirname(current);
  }
  return current === root;
}
