import { readFileSync, statSync } from "node:fs";
import { dirname, extname, resolve, win32 } from "node:path";
import { createHash } from "node:crypto";
import { projectAssetFormats } from "./project-asset-formats.js";
import { planWebguiBundle } from "./webgui-bundle.js";

export function embedProjectAssets(reachable) {
  const cache = new Map();
  const assets = new Map();
  for (const fn of reachable) {
    for (const request of fn.assets ?? []) {
      const { expression, index, kind, filename, fail } = request;
      if (kind.startsWith("webgui-")) {
        const bundle = planWebguiBundle(request);
        expression.embeddedBundle = {
          ...bundle,
          files: bundle.files.map(({ source, key, format }) => {
            try { return { key, format, name: store(source) }; }
            catch (error) { fail(expression.args[index], `Cannot package web asset '${source}': ${error.message}`); }
          }),
        };
        continue;
      }
      const input = expression.args[index];
      const path = input.value;
      const extension = extname(path).toLowerCase();
      const format = projectAssetFormats[kind];
      if (win32.isAbsolute(path) || /^[A-Za-z]:/u.test(path) || !format.extensions.has(extension)) {
        fail(input, format.invalidPath);
      }
      const resolved = resolve(dirname(filename), path);
      try {
        expression.embeddedAsset = {
          index, name: store(resolved), format: format.format?.(extension) ?? extension.slice(1), text: format.text,
        };
      } catch (error) {
        fail(input, `Cannot package ${format.label} '${path}': ${error.message}`);
      }
    }
  }
  return assets;

  function store(path) {
    if (cache.has(path)) return cache.get(path);
    if (!statSync(path).isFile()) throw new Error("expected a regular file");
    const bytes = readFileSync(path);
    const digest = createHash("sha256").update(bytes).digest("hex");
    const extension = extname(path).toLowerCase();
    const suffix = /^\.[a-z0-9]+$/u.test(extension) ? extension : ".bin";
    const name = `jayess_asset_${digest}${suffix}`;
    assets.set(name, bytes);
    cache.set(path, name);
    return name;
  }
}
