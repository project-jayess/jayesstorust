import { createDirectoriesSync, lstatSync, readBytesSync, readTextSync, realPathSync, statSync } from "jayess:fs";
import { dirname, join } from "jayess:path";
import { join as merge, length } from "jayess:array";
import { fromArray, fromUtf8, length as byteLength, startsWith as bytesStartWith } from "jayess:bytes";
import { slice, startsWith } from "jayess:string";
import { copySync } from "jayess:stream";
import { parse } from "jayess:json";
import { failAt } from "./diagnostic.js";

function assetError(asset, cause) {
  failAt(asset.filename, asset.line, asset.column,
    merge(["Cannot package ", asset.kind, " '", asset.source, "': ", cause], ""));
}

function validateFont(asset) {
  if (asset.format === "json") {
    const text = readTextSync(asset.source);
    parse(startsWith(text, "\uFEFF") ? slice(text, 1) : text);
    return;
  }
  const bytes = readBytesSync(asset.source);
  const fontHeader = bytesStartWith(bytes, fromArray([0, 1, 0, 0]))
    || bytesStartWith(bytes, fromUtf8("true")) || bytesStartWith(bytes, fromUtf8("OTTO"));
  if (byteLength(bytes) < 12 || !fontHeader) {
    throw "expected a TrueType or OpenType font header";
  }
}

export function validateProjectAssets(assets) {
  for (const asset of assets) {
    try {
      if (!statSync(asset.source).isFile) { throw "expected a regular file"; }
      if (asset.kind === "xml") { readTextSync(asset.source); }
      if (asset.kind === "font") { validateFont(asset); }
    } catch (message) { assetError(asset, message); }
  }
}

export function writeProjectAssets(sources, assets) {
  if (length(assets) === 0) { return; }
  const directory = join(sources, "jayess-assets");
  createDirectoriesSync(directory);
  if (lstatSync(directory).isSymbolicLink || dirname(realPathSync(directory)) !== realPathSync(sources)) {
    throw "Invalid generated asset directory";
  }
  for (const asset of assets) {
    try { copySync(asset.source, join(directory, asset.output)); }
    catch (message) { assetError(asset, message); }
  }
}
