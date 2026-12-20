import { cefClientManifest } from "./cef-build.js";

function mergeFeatures(alias, table, previous, location) {
  if (!previous) return location;
  const { features: used = [], ...source } = previous;
  const { features: additional = [], ...requested } = location;
  if (JSON.stringify(source) !== JSON.stringify(requested)) {
    throw new Error(`Conflicting definitions for Cargo dependency '${alias}' in ${table}`);
  }
  const features = [...new Set([...used, ...additional])];
  return features.length ? { ...previous, features } : previous;
}

export function cargoManifest({ dependencies, sharedLibrary, buildScript, cef }) {
  const packageFields = ['[package]', 'name = "jayess_program"', 'version = "0.0.0"', 'edition = "2021"'];
  if (buildScript) packageFields.push(`build = ${JSON.stringify(buildScript)}`);
  if (cef) packageFields.push('default-run = "jayess_program"');
  const workspace = [...dependencies].some(({ rustAwareResolver }) => rustAwareResolver)
    ? '[workspace]\nresolver = "3"' : "[workspace]";
  const sections = [packageFields.join("\n"), workspace];
  if (cef) sections.push(cefClientManifest);
  else if (sharedLibrary) sections.push('[lib]\ncrate-type = ["cdylib"]');
  const tables = new Map();
  for (const { name, alias, location, target, build } of dependencies) {
    const kind = build ? "build-dependencies" : "dependencies";
    const table = target ? `[target.${JSON.stringify(target)}.${kind}]` : `[${kind}]`;
    if (!tables.has(table)) tables.set(table, new Map());
    const entries = tables.get(table);
    entries.set(alias, mergeFeatures(alias, table, entries.get(alias), { package: name, ...location }));
  }
  for (const [table, entries] of tables) {
    sections.push([table, ...Array.from(entries, ([alias, fields]) => {
      const value = Object.entries(fields).map(([key, value]) => `${key} = ${JSON.stringify(value)}`).join(", ");
      return `${alias} = { ${value} }`;
    })].join("\n"));
  }
  return sections.join("\n\n") + "\n";
}
