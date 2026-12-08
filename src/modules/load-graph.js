import { readFileSync, realpathSync } from "node:fs";
import { syntaxError } from "../diagnostic.js";
import { parseModule } from "../parser.js";
import { resolveSource } from "./resolve-source.js";
import { loadRustCrate } from "./rust-crates.js";
import { rustImportDeclarations } from "./resolve-rust-import.js";
import { resolveBuiltin } from "../stdlib/resolve-builtin.js";
import { MissingRegistrySource, registrySourcesOption } from "./registry-source.js";

export function loadGraph(entryFilename, {
  filename: diagnosticName = entryFilename, rustCrates = {}, cargoManifest, [registrySourcesOption]: registrySources,
} = {}) {
  const loaded = new Map();
  const dependencies = new Map();
  const ordered = [];
  const entryPath = realpathSync(entryFilename);
  const declaration = rustImportDeclarations(entryPath, { cargoManifest, rustCrates, registrySources });

  function visit(filename, displayName = filename, packageRoot) {
    const cached = loaded.get(filename);
    if (cached) return cached;

    const source = readFileSync(filename, "utf8");
    const fail = (node, message) => { throw syntaxError(source, displayName, node.offset, message); };
    const id = loaded.size;
    const module = { ...parseModule(source, displayName, id), fail, id, filename, loading: true };
    loaded.set(filename, module);
    const edges = [...module.imports, ...module.exports]
      .filter((edge) => edge.specifier !== undefined)
      .sort((left, right) => left.offset - right.offset);
    for (const edge of edges) {
      if (resolveBuiltin(edge, fail)) continue;
      if (edge.specifier.startsWith("rust:")) {
        if (!module.imports.includes(edge) || edge.whole) {
          fail(edge, "Rust crate imports require an explicit named import list");
        }
        const name = edge.specifier.slice("rust:".length);
        let definition;
        try {
          definition = declaration(name, packageRoot);
        } catch (error) {
          if (error instanceof MissingRegistrySource) {
            const diagnostic = syntaxError(source, displayName, edge.offset, error.message);
            diagnostic.cause = error;
            throw diagnostic;
          }
          fail(edge, error.message);
        }
        edge.target = loadRustCrate(name, definition, fail, edge, dependencies);
        continue;
      }
      let resolved;
      try {
        resolved = resolveSource(filename, edge.specifier, packageRoot);
      } catch (error) {
        fail(edge, error.message);
      }
      if (loaded.get(resolved.filename)?.loading) fail(edge, `Circular import of '${edge.specifier}'`);
      edge.target = visit(resolved.filename, resolved.filename, resolved.packageRoot);
    }
    module.loading = false;
    ordered.push(module);
    return module;
  }

  const entry = visit(entryPath, diagnosticName);
  return { entry, ordered };
}
