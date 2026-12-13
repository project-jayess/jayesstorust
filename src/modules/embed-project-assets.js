import { readFileSync, statSync } from "node:fs";
import { dirname, extname, resolve, win32 } from "node:path";
import { createHash } from "node:crypto";
import { projectAssetFormats } from "./project-asset-formats.js";

export function embedProjectAssets(reachable) {
  const cache = new Map();
  const assets = new Map();
  for (const fn of reachable) {
    for (const { expression, index, kind, filename, fail } of fn.assets ?? []) {
      const input = expression.args[index];
      const path = input.value;
      const extension = extname(path).toLowerCase();
      const format = projectAssetFormats[kind];
      if (win32.isAbsolute(path) || /^[A-Za-z]:/u.test(path) || !format.extensions.has(extension)) {
        fail(input, format.invalidPath);
      }
      const resolved = resolve(dirname(filename), path);
      const key = `${kind}:${resolved}`;
      if (!cache.has(key)) {
        try {
          if (!statSync(resolved).isFile()) throw new Error("expected a regular file");
          const bytes = readFileSync(resolved);
          format.validate?.(bytes, extension);
          const digest = createHash("sha256").update(bytes).digest("hex");
          const assetName = `jayess_asset_${digest}${extension}`;
          assets.set(assetName, bytes);
          cache.set(key, assetName);
        } catch (error) {
          fail(input, `Cannot package ${format.label} '${path}': ${error.message}`);
        }
      }
      expression.embeddedAsset = {
        index, name: cache.get(key), format: format.format?.(extension) ?? extension.slice(1), text: format.text,
      };
    }
  }
  return assets;
}
