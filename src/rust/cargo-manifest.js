export function cargoManifest({ dependencies, sharedLibrary }) {
  const sections = ['[package]\nname = "jayess_program"\nversion = "0.0.0"\nedition = "2021"', "[workspace]"];
  if (sharedLibrary) sections.push('[lib]\ncrate-type = ["cdylib"]');
  const tables = new Map();
  for (const { name, alias, location, target } of dependencies) {
    const table = target ? `[target.${JSON.stringify(target)}.dependencies]` : "[dependencies]";
    if (!tables.has(table)) tables.set(table, [table]);
    const fields = Object.entries({ package: name, ...location });
    const value = fields.map(([key, value]) => `${key} = ${JSON.stringify(value)}`).join(", ");
    tables.get(table).push(`${alias} = { ${value} }`);
  }
  for (const lines of tables.values()) sections.push(lines.join("\n"));
  return sections.join("\n\n") + "\n";
}
