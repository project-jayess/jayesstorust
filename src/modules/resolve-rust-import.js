import { join } from "node:path";
import { cargoCrate, cargoProject, packageCargoProject } from "./cargo-project.js";
import { readProjectCrates, resolveCratePaths } from "./project-crates.js";
import { readProjectPackage } from "./project-package.js";

export function rustImportDeclarations(entryPath, { cargoManifest, rustCrates, registrySources }) {
  const packageProjects = new Map();
  let app;
  let legacy;

  function cachedProject(load) {
    const project = load();
    const dependencies = new Map();
    return (name) => {
      if (!dependencies.has(name)) dependencies.set(name, cargoCrate(project, name, registrySources));
      return dependencies.get(name);
    };
  }

  function packageDeclarations(root) {
    const pkg = readProjectPackage(entryPath, join(root, "package.json"));
    const explicit = pkg?.settings.rustCrates === undefined
      ? {} : resolveCratePaths(pkg.settings.rustCrates, pkg.filename);
    let cargo;
    return (name) => {
      if (Object.hasOwn(explicit, name)) return explicit[name];
      cargo ??= cachedProject(() => packageCargoProject(root));
      return cargo(name);
    };
  }

  return (name, packageRoot) => {
    if (Object.hasOwn(rustCrates, name)) return rustCrates[name];
    if (packageRoot) {
      if (!packageProjects.has(packageRoot)) {
        packageProjects.set(packageRoot, packageDeclarations(packageRoot));
      }
      const definition = packageProjects.get(packageRoot)(name);
      if (definition) return definition;
    }
    legacy ??= cargoManifest === undefined ? readProjectCrates(entryPath) : {};
    if (Object.hasOwn(legacy, name)) return legacy[name];
    app ??= cachedProject(() => cargoProject(entryPath, cargoManifest));
    return app(name);
  };
}
