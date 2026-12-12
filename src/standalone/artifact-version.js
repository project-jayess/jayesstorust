import { asBoolean, asString, get } from "jayess:json";
import { endsWith, includes, slice } from "jayess:string";
import { join } from "jayess:array";

function validVersion(version) {
  const alphanumeric = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  if (version === "" || !includes(alphanumeric, slice(version, 0, 1)) || endsWith(version, ".")) { return false; }
  const allowed = join([alphanumeric, ".+-"], "");
  for (const char of version) {
    if (!includes(allowed, char)) { return false; }
  }
  return true;
}

export function artifactVersion(manifest, settings, filename) {
  const option = settings === null ? null : get(settings, "versionedArtifacts");
  if (option !== null) {
    const enabled = asBoolean(option);
    if (enabled === null) { throw join([filename, ": versionedArtifacts must be a boolean"], ""); }
    if (!enabled) { return ""; }
  }
  const field = get(manifest, "version");
  if (field === null) { return ""; }
  const version = asString(field) ?? "";
  if (!validVersion(version)) {
    throw join([filename, ": version must be a portable artifact name suffix"], "");
  }
  return version;
}
