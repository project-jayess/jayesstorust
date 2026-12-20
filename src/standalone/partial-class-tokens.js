import { get, join, length, mutable, pop, push } from "jayess:array";
import { cursor, fail } from "./cursor.js";
import { lex, tokenList } from "./lexer.js";
import { partialFragments } from "./partial-class-fragments.js";

function copy(target, source, start, end) {
  var index = start;
  while (index < end) {
    const token = get(source, index);
    if (token === null) { throw "Missing partial class token"; }
    push(target, token);
    index = index + 1;
  }
}

function partsFor(head, local, catalog) {
  const result = partialFragments();
  for (const part of local) { if (part.name === head.name) { push(result, part); } }
  for (const part of catalog.parts) {
    if (part.name === head.name && part.path !== head.path) { push(result, part); }
  }
  return result;
}

function claim(catalog, head, filename) {
  for (const part of catalog.parts) {
    if (part.name === head.name) {
      for (const owner of catalog.owners) {
        if (owner.name === head.name) {
          if (owner.path !== head.path) {
            fail(cursor(head.tokens, filename, head.start), join(["Partial class '", head.name,
              "' is already assembled in '", owner.path, "'. Import the class from that module"], ""));
          }
          return;
        }
      }
      push(catalog.owners, { name: head.name, path: head.path });
      return;
    }
  }
}

function writeClass(target, head, local, parts, filename) {
  copy(target, head.tokens, head.classStart, head.header);
  var base = "";
  for (const part of parts) {
    if (part.base === "") { continue; }
    if (base === "") {
      base = part.base;
      copy(target, part.tokens, part.header, part.open);
    } else if (part.base !== base) {
      fail(cursor(part.tokens, filename, part.header), join(["Conflicting base classes for partial class '", head.name, "'"], ""));
    }
  }
  copy(target, head.tokens, head.open, head.open + 1);
  for (const part of parts) { copy(target, part.tokens, part.open + 1, part.close); }
  copy(target, head.tokens, head.close, head.close + 1);
  var named = false;
  var defaultExport = false;
  for (const part of local) {
    if (part.name === head.name && part.exported !== "") {
      if (part.exported === "default") { defaultExport = true; }
      else { named = true; }
    }
  }
  if (named) { writeExport(target, head.name, "", filename); }
  if (defaultExport) { writeExport(target, head.name, " as default", filename); }
}

function writeExport(target, name, alias, filename) {
  const statement = lex(join(["export { ", name, alias, " };"], ""), filename);
  copy(target, statement, 0, length(statement) - 1);
}

export function mergePartialTokens(tokens, filename, local, catalog) {
  if (length(local) === 0) { return tokens; }
  const merged = tokenList(filename);
  const written = mutable([""]);
  pop(written);
  var start = 0;
  for (const head of local) {
    copy(merged, tokens, start, head.start);
    start = head.end;
    var known = false;
    for (const name of written) { if (name === head.name) { known = true; break; } }
    if (known) { continue; }
    claim(catalog, head, filename);
    writeClass(merged, head, local, partsFor(head, local, catalog), filename);
    push(written, head.name);
  }
  copy(merged, tokens, start, length(tokens));
  return merged;
}
