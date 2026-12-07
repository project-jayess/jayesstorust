import { rustModuleDeclarations } from "./rust-module-declarations.js";
import { withoutRustComments } from "./rust-source-tokens.js";

export function rustModuleSources(source, loadModule) {
  const root = { body: withoutRustComments(source) };
  const sources = new Map();
  return (path) => {
    let parent = root;
    const components = [];
    const paths = [];
    for (const component of path) {
      components.push(component);
      const prefix = components.join("::");
      if (!sources.has(prefix)) {
        parent.declarations ??= rustModuleDeclarations(parent.body);
        const declared = parent.declarations.get(component);
        const loaded = declared?.external ? loadModule?.([...components], [...paths, declared.path]) : undefined;
        const body = declared?.body ?? (loaded === undefined ? undefined : withoutRustComments(loaded));
        sources.set(prefix, body === undefined ? undefined : { body, path: declared?.path });
      }
      const entry = sources.get(prefix);
      if (!entry) return undefined;
      parent = entry;
      paths.push(entry.path);
    }
    return parent.body;
  };
}
