import { cargoCrate, cargoProject, packageCargoProject } from "./cargo-project.js";
import { readProjectCrates } from "./project-crates.js";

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

  return (name, packageRoot) => {
    if (Object.hasOwn(rustCrates, name)) return rustCrates[name];
    if (packageRoot) {
      if (!packageProjects.has(packageRoot)) {
        packageProjects.set(packageRoot, cachedProject(() => packageCargoProject(packageRoot)));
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
