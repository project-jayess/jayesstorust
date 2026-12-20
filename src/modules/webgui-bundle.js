import { readdirSync, statSync } from "node:fs";
import { dirname, extname, relative, resolve, sep, win32 } from "node:path";
import { projectAssetFormats } from "./project-asset-formats.js";

function outside(relativePath) {
  return relativePath === ".." || relativePath.startsWith(`..${sep}`) || win32.isAbsolute(relativePath);
}

function bundledFile(root, source) {
  return {
    source,
    key: relative(root, source).split(sep).join("/"),
    format: projectAssetFormats.web.format(extname(source).toLowerCase()) ?? "application/octet-stream",
  };
}

function filesIn(root) {
  return readdirSync(root, { withFileTypes: true })
    .sort((left, right) => left.name < right.name ? -1 : left.name === right.name ? 0 : 1)
    .flatMap((entry) => {
      const path = resolve(root, entry.name);
      if (entry.isDirectory()) return filesIn(path);
      if (entry.isFile()) return [path];
      throw new Error(`expected a regular file or directory at '${path}'`);
    });
}

export function planWebguiBundle({ expression, kind, filename, fail }) {
  const [first, second] = expression.args;
  const sourceDir = dirname(filename);
  const path = (input) => {
    if (input?.kind !== "string" || !input.value || win32.isAbsolute(input.value) || /^[A-Za-z]:/u.test(input.value)) {
      fail(input ?? first, "WebGUI asset paths require relative string literals");
    }
    return input.value;
  };
  const entry = resolve(sourceDir, path(first));
  if (kind === "webgui-files") {
    if (second?.kind !== "array") fail(second ?? first, "WebGUI assets require an array of relative path literals");
    const sources = [...new Set([entry, ...second.elements.map((item) => resolve(sourceDir, path(item)))])];
    let root = dirname(entry);
    while (sources.some((source) => outside(relative(root, source)))) {
      if (dirname(root) === root) fail(first, "WebGUI page and assets must share a filesystem root");
      root = dirname(root);
    }
    const files = sources.map((source) => bundledFile(root, source));
    if (files[0].format !== "text/html") fail(first, "WebGUI entry must be an HTML file");
    return { entry: files[0].key, files, inputs: 2 };
  }

  const explicit = kind === "webgui-entry";
  const root = explicit ? resolve(sourceDir, path(second)) : entry;
  let sources;
  try {
    if (!statSync(root).isDirectory()) throw new Error("expected a directory");
    sources = filesIn(root);
  } catch (error) {
    fail(explicit ? second : first, `Cannot package WebGUI directory: ${error.message}`);
  }
  const files = sources.map((source) => bundledFile(root, source));
  const nested = resolve(root, explicit ? path(first) : "index.html");
  const page = files.find(({ source }) => source === nested)
    ?? (explicit ? files.find(({ source }) => source === entry) : undefined);
  if ((explicit || page) && page?.format !== "text/html") fail(first, "WebGUI entry must be an HTML file inside the packaged directory");
  return { entry: page?.key ?? null, files, inputs: explicit ? 2 : 1 };
}
