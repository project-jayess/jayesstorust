export function artifactVersion(pkg, enabled = true) {
  if (typeof enabled !== "boolean") throw new TypeError("versionedArtifacts must be a boolean");
  const version = pkg?.manifest.version;
  if (!enabled || version === undefined) return "";
  if (typeof version !== "string" || /^[\dA-Za-z][\dA-Za-z.+-]*/u.exec(version)?.[0] !== version || version.endsWith(".")) {
    throw new Error(`${pkg.filename}: version must be a portable artifact name suffix`);
  }
  return version;
}
