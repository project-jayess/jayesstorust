import { statSync, realPathSync, readTextSync } from "jayess:fs";
import { dirname, isAbsolute, join as pathJoin } from "jayess:path";
import { includes, split, startsWith } from "jayess:string";
import { get as jsonGet, parse, kind } from "jayess:json";
import { mutable, push, pop, get, length, join } from "jayess:array";
import { exportTargets } from "./package-exports.js";
import { stringField } from "./json-fields.js";
import { inside, sourceFile } from "./source-path.js";

function packageParts(specifier) {
  const parts = mutable([""]);
  for (const part of split(specifier, "/")) {
    if (part === "" || part === "." || part === ".." || includes(part, "\\") ||
        includes(part, ":") || includes(part, "*") || includes(part, "\0")) {
      throw join(["Invalid package specifier '", specifier, "'"], "");
    }
    push(parts, part);
  }
  const first = get(parts, 1) ?? "";
  const scoped = startsWith(first, "@");
  const second = get(parts, 2) ?? "";
  if (scoped && (first === "@" || second === "")) { throw "Expected a scoped package name"; }
  const name = scoped ? join([first, second], "/") : first;
  const subpath = mutable([""]);
  pop(subpath);
  var index = scoped ? 3 : 2;
  while (index < length(parts)) {
    const part = get(parts, index);
    if (part !== null) { push(subpath, part); }
    index = index + 1;
  }
  return { name, subpath: join(subpath, "/") };
}

function entrySource(root, metadata, subpath) {
  const manifest = parse(readTextSync(metadata));
  if (kind(manifest) !== "object") { throw "Expected an object in package.json"; }
  const key = subpath === "" ? "." : join(["./", subpath], "");
  const exports = jsonGet(manifest, "exports");
  const targets = exports === null
    ? mutable([subpath !== "" ? subpath : (stringField(manifest, "jayess") ?? stringField(manifest, "main") ?? "index.js")])
    : exportTargets(exports, key);
  const packageRoot = realPathSync(root);
  for (const target of targets) {
    if ((exports !== null && !startsWith(target, "./")) || isAbsolute(target) || includes(target, "*")) {
      throw join([metadata, ": invalid package entry point '", target, "'"], "");
    }
    const path = pathJoin(packageRoot, target);
    if (!inside(packageRoot, path)) { throw join([metadata, ": package entry escapes its directory"], ""); }
    const filename = sourceFile(path);
    if (filename !== "" && !inside(packageRoot, filename)) {
      throw join([metadata, ": package entry escapes its directory"], "");
    }
    if (filename !== "") { return { filename, packageRoot }; }
  }
  throw join([metadata, ": no usable Jayess source for '", key, "'"], "");
}

export function packageSource(importer, specifier) {
  const parts = packageParts(specifier);
  var directory = dirname(importer);
  while (true) {
    const root = pathJoin(directory, "node_modules", parts.name);
    const metadata = pathJoin(root, "package.json");
    if (statSync(metadata).isFile) { return entrySource(root, metadata, parts.subpath); }
    const parent = dirname(directory);
    if (parent === directory) { break; }
    directory = parent;
  }
  throw join([importer, ": package '", parts.name, "' is not installed"], "");
}
