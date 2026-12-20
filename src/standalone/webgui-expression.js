import { join, mutable, pop, push } from "jayess:array";
import { accept, ahead, at, expect, fail, peek, take } from "./cursor.js";
import { requireKnownKind } from "./value-kind.js";
import { quote } from "./rust-text.js";
import { textValue, value } from "./rust-expression.js";
import { webguiBundle, webguiPaths, webguiSourcePath } from "./webgui-bundle.js";

function options(syntax, read) {
  const item = read();
  if (item.valueKind !== "null") { requireKnownKind(syntax, item.valueKind, "record", "WebGUI options"); }
  accept(syntax, ",");
  expect(syntax, ")");
  return item.code;
}

function optionalSettings(syntax, read) {
  if (accept(syntax, ")")) { return ""; }
  expect(syntax, ",");
  return accept(syntax, ")") ? "" : options(syntax, read);
}

function bundleCall(state, token, directory, assets, mode, settings, backend) {
  const bundle = webguiBundle(state, token, directory, assets, mode);
  const entry = bundle.entry === "" ? "None" : join(["Some(", quote(bundle.entry), ")"], "");
  const files = mutable([""]);
  pop(files);
  for (const file of bundle.files) {
    push(files, join(["(", quote(file.key), ", (", quote(file.format), ", include_bytes!(",
      quote(join(["jayess-assets/", file.output], "")), ")))"], ""));
  }
  const tail = settings === "" ? "" : join([", ", settings], "");
  return value(join(["runtime::", backend, "_load_packed(vec![runtime::packed_webgui((", entry,
    ", vec![", join(files, ", "), "]))", tail, "])"], ""), "record");
}

function folderOrInline(state, directoryCall, first, source, settings, backend) {
  if (directoryCall) {
    literalPath(state.syntax, first, source);
    return bundleCall(state, first, first, webguiPaths(), "directory", settings, backend);
  }
  const tail = settings === "" ? "" : join([", ", settings], "");
  return value(join(["runtime::", backend, "_load(vec![", source.code, tail, "])"], ""), "record");
}

function literalPath(syntax, token, expression) {
  if (token.kind !== "string" || expression.code !== textValue(token.text)) {
    fail(syntax, "WebGUI asset paths require relative string literals");
  }
}

export function readWebguiCall(state, read, directoryCall, backend) {
  const syntax = state.syntax;
  const first = peek(syntax);
  const source = read();
  requireKnownKind(syntax, source.valueKind, "string", "WebGUI source");
  if (at(syntax, ")") || (at(syntax, ",") && ahead(syntax, 1).text === ")")) {
    return folderOrInline(state, directoryCall, first, source, optionalSettings(syntax, read), backend);
  }
  expect(syntax, ",");
  if (!directoryCall && accept(syntax, "[")) {
    literalPath(syntax, first, source);
    const assets = webguiPaths();
    while (!accept(syntax, "]")) {
      push(assets, webguiSourcePath(syntax, take(syntax)));
      if (!accept(syntax, ",")) { expect(syntax, "]"); break; }
    }
    return bundleCall(state, first, first, assets, "files", optionalSettings(syntax, read), backend);
  }
  if (directoryCall && peek(syntax).kind === "string") {
    const dir = peek(syntax);
    const folder = read();
    literalPath(syntax, first, source);
    literalPath(syntax, dir, folder);
    return bundleCall(state, first, dir, webguiPaths(), "entry", optionalSettings(syntax, read), backend);
  }
  return folderOrInline(state, directoryCall, first, source, options(syntax, read), backend);
}
