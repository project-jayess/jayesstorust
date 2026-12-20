import { join, length, mutable, pop, push } from "jayess:array";
import { dirname, extname, isAbsolute, resolve } from "jayess:path";
import { slice, startsWith, toLower } from "jayess:string";
import { failAt } from "./diagnostic.js";
import { webAssetType } from "./web-asset-type.js";

export function assetList() {
  const assets = mutable([{ source: "", output: "", format: "", kind: "", filename: "", line: 0, column: 0 }]);
  pop(assets);
  return assets;
}

export function packedAssetKind(target) {
  if (target === "runtime::webview_packAsset") { return "web"; }
  if (target === "runtime::webgui_load") { return "webgui-load"; }
  if (target === "runtime::webgui_loadDir") { return "webgui-dir"; }
  if (target === "runtime::cef_load") { return "cef-load"; }
  if (target === "runtime::cef_loadDir") { return "cef-dir"; }
  return "";
}

function assetFormat(path) {
  if (path === "" || isAbsolute(path) || startsWith(path, "\\") || slice(path, 1, 2) === ":") { return ""; }
  const extension = toLower(extname(path));
  return webAssetType(slice(extension, 1));
}

export function planAsset(native, syntax, token, kind) {
  const path = token.text;
  const format = assetFormat(path);
  if (format === "") {
    failAt(syntax.filename, token.line, token.column, join(["Packaged ", kind, " assets require a relative path with a supported extension"], ""));
  }
  const source = resolve(dirname(syntax.path), path);
  return rememberAsset(native, syntax, token, source, kind, format, toLower(extname(path)));
}

export function planWebguiFile(native, syntax, token, source) {
  const format = webAssetType(slice(toLower(extname(source)), 1));
  return rememberAsset(native, syntax, token, source, "webgui", format === "" ? "application/octet-stream" : format, ".bin");
}

function rememberAsset(native, syntax, token, source, kind, format, extension) {
  for (const saved of native.assets) {
    if (saved.source === source && saved.kind === kind) { return saved; }
  }
  const output = join(["asset_", length(native.assets), extension], "");
  const asset = { source, output, format, kind, filename: syntax.filename, line: token.line, column: token.column };
  push(native.assets, asset);
  return asset;
}
