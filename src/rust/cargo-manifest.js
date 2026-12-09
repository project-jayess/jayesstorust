export function cargoManifest({ dependencies, sharedLibrary, buildScript }) {
  const packageFields = ['[package]', 'name = "jayess_program"', 'version = "0.0.0"', 'edition = "2021"'];
  if (buildScript) packageFields.push(`build = ${JSON.stringify(buildScript)}`);
  const sections = [packageFields.join("\n"), "[workspace]"];
  if (sharedLibrary) sections.push('[lib]\ncrate-type = ["cdylib"]');
  const tables = new Map();
  for (const { name, alias, location, target, build } of dependencies) {
    const kind = build ? "build-dependencies" : "dependencies";
    const table = target ? `[target.${JSON.stringify(target)}.${kind}]` : `[${kind}]`;
    if (!tables.has(table)) tables.set(table, [table]);
    const fields = Object.entries({ package: name, ...location });
    const value = fields.map(([key, value]) => `${key} = ${JSON.stringify(value)}`).join(", ");
    tables.get(table).push(`${alias} = { ${value} }`);
  }
  for (const lines of tables.values()) sections.push(lines.join("\n"));
  return sections.join("\n\n") + "\n";
}
