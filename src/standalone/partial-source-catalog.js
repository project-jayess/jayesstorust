import { join as textJoin, mutable, pop, push } from "jayess:array";
import { listSync, lstatSync, readTextSync, realPathSync } from "jayess:fs";
import { extname, join } from "jayess:path";
import { includes } from "jayess:string";
import { lex } from "./lexer.js";
import { partialFragments, scanPartialFragments } from "./partial-class-fragments.js";
import { mergePartialTokens } from "./partial-class-tokens.js";
import { sourcePaths } from "./partial-source-roots.js";

export function emptyPartialCatalog() {
  const owners = mutable([{ name: "", path: "" }]);
  pop(owners);
  return { parts: partialFragments(), owners };
}

function mayContainPartial(source) {
  return includes(source, "partial") && includes(source, "class");
}

function scanDirectory(directory, entry, visited, parts) {
  for (const path of visited) { if (path === directory) { return; } }
  push(visited, directory);
  for (const name of listSync(directory)) {
    if (name === "node_modules" || name === ".git") { continue; }
    const path = join(directory, name);
    const info = lstatSync(path);
    if (info.isDirectory && !info.isSymbolicLink) { scanDirectory(path, entry, visited, parts); }
    else if (info.isFile && !info.isSymbolicLink && extname(path) === ".js" && path !== entry) {
      const source = readTextSync(path);
      if (mayContainPartial(source)) {
        for (const part of scanPartialFragments(lex(source, path), path, path)) { push(parts, part); }
      }
    }
  }
}

export function partialSourceCatalog(entry, roots) {
  const catalog = emptyPartialCatalog();
  const visited = sourcePaths();
  for (const root of roots) {
    const info = lstatSync(root);
    if (!info.isDirectory || info.isSymbolicLink) {
      throw textJoin(["Partial class source directory '", root, "' must be a directory"], "");
    }
    scanDirectory(realPathSync(root), entry, visited, catalog.parts);
  }
  return catalog;
}

export function partialSourceTokens(source, path, filename, catalog) {
  const tokens = lex(source, filename);
  if (!mayContainPartial(source)) { return tokens; }
  return mergePartialTokens(tokens, filename, scanPartialFragments(tokens, filename, path), catalog);
}
