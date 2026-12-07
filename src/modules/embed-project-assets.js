import { readFileSync } from "node:fs";
import { dirname, extname, isAbsolute, resolve } from "node:path";
import { createHash } from "node:crypto";

const fontExtensions = new Set([".json", ".ttf", ".otf"]);

function validateFont(bytes, extension) {
  if (extension === ".json") {
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } else if (bytes.length < 12 || ![0x00010000, 0x74727565, 0x4f54544f].includes(bytes.readUInt32BE())) {
    throw new Error("expected a TrueType or OpenType font header");
  }
}

export function embedProjectAssets(reachable) {
  const cache = new Map();
  const assets = new Map();
  for (const fn of reachable) {
    for (const { expression, index, filename, fail } of fn.assets ?? []) {
      const input = expression.args[index];
      const path = input.value;
      const extension = extname(path).toLowerCase();
      if (isAbsolute(path) || /^[A-Za-z]:/u.test(path) || !fontExtensions.has(extension)) {
        fail(input, "Packaged fonts require a relative JSON, TTF, or OTF path");
      }
      const resolved = resolve(dirname(filename), path);
      if (!cache.has(resolved)) {
        try {
          const bytes = readFileSync(resolved);
          validateFont(bytes, extension);
          const digest = createHash("sha256").update(bytes).digest("hex");
          const assetName = `jayess_asset_${digest}${extension}`;
          assets.set(assetName, bytes);
          cache.set(resolved, assetName);
        } catch (error) {
          fail(input, `Cannot package font '${path}': ${error.message}`);
        }
      }
      expression.embeddedAsset = { index, name: cache.get(resolved), format: extension.slice(1) };
    }
  }
  return assets;
}
