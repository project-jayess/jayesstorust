import { join as textJoin, mutable, pop, push } from "jayess:array";
import { listSync, lstatSync, statSync } from "jayess:fs";
import { dirname, isAbsolute, join, relative, resolve } from "jayess:path";
import { replaceAll, slice, startsWith } from "jayess:string";
import { failAt } from "./diagnostic.js";
import { planWebguiFile } from "./asset-plan.js";

export function webguiPaths() {
  const paths = mutable([""]);
  pop(paths);
  return paths;
}

function fail(syntax, token, message) {
  failAt(syntax.filename, token.line, token.column, message);
}

export function webguiSourcePath(syntax, token) {
  const path = token.text;
  if (token.kind !== "string" || path === "" || isAbsolute(path) || startsWith(path, "\\") || slice(path, 1, 2) === ":") {
    fail(syntax, token, "WebGUI asset paths require relative string literals");
  }
  return resolve(dirname(syntax.path), path);
}

function webPath(root, path) {
  return replaceAll(relative(root, path), "\\", "/");
}

function outside(root, path) {
  const key = webPath(root, path);
  return key === ".." || startsWith(key, "../") || startsWith(key, "/") || slice(key, 1, 2) === ":";
}

function listFiles(directory, files) {
  for (const name of listSync(directory)) {
    const path = join(directory, name);
    const entry = lstatSync(path);
    if (entry.isSymbolicLink) { throw textJoin(["expected a regular file or directory at '", path, "'"], ""); }
    if (entry.isDirectory) { listFiles(path, files); }
    else if (entry.isFile) { push(files, path); }
    else { throw textJoin(["expected a regular file or directory at '", path, "'"], ""); }
  }
}

function addFile(files, path) {
  for (const item of files) { if (item === path) { return; } }
  push(files, path);
}

function commonRoot(syntax, token, entry, files) {
  var root = dirname(entry);
  for (const file of files) {
    while (outside(root, file)) {
      const parent = dirname(root);
      if (parent === root) { fail(syntax, token, "WebGUI page and assets must share a filesystem root"); }
      root = parent;
    }
  }
  return root;
}

export function webguiBundle(state, first, directory, assets, mode) {
  const syntax = state.syntax;
  const path = webguiSourcePath(syntax, first);
  const files = webguiPaths();
  var root = "";
  if (mode === "files") {
    addFile(files, path);
    for (const asset of assets) { addFile(files, asset); }
    root = commonRoot(syntax, first, path, files);
  } else {
    const token = mode === "entry" ? directory : first;
    root = mode === "entry" ? webguiSourcePath(syntax, directory) : path;
    try {
      if (!statSync(root).isDirectory) { throw "expected a directory"; }
      listFiles(root, files);
    } catch (message) { fail(syntax, token, textJoin(["Cannot package WebGUI directory: ", message], "")); }
  }

  var primary = mode === "directory" ? join(root, "index.html") : path;
  if (mode === "entry") {
    const nested = resolve(root, first.text);
    for (const file of files) { if (file === nested) { primary = nested; break; } }
  }
  var entry = "";
  const entries = mutable([{ key: "", format: "", output: "" }]);
  pop(entries);
  for (const file of files) {
    const asset = planWebguiFile(state.native, syntax, first, file);
    const key = webPath(root, file);
    if (file === primary) {
      if (asset.format !== "text/html") { fail(syntax, first, "WebGUI entry must be an HTML file"); }
      entry = key;
    }
    push(entries, { key, format: asset.format, output: asset.output });
  }
  if (mode === "entry" && entry === "") { fail(syntax, first, "WebGUI entry must be an HTML file inside the packaged directory"); }
  return { entry, files: entries };
}
