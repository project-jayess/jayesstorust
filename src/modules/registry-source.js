export const registrySourcesOption = Symbol("Jayess registry sources");

export function registrySourceKey(name, requirement) {
  return `${name}@${requirement}`;
}

export class MissingRegistrySource extends Error {
  constructor(name, version, location) {
    super(version === undefined
      ? `Cargo dependency '${name}' needs an exact version or unambiguous Cargo.lock entry for transpile-only signature discovery. Use compileFile() to resolve '${location.version}'.`
      : `Rust source for '${name} ${version}' is unavailable. Fetch the Cargo project dependencies first or use compileFile().`);
    this.packageName = name;
    this.version = version;
    this.location = location;
  }
}
