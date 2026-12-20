import { asBoolean, asString, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { optionValue } from "./compiler-options.js";

export function emptyLibrary() {
  return { enabled: false, checked: false, parameters: parse("{}"), returns: parse("{}") };
}

function layoutMap(settings, options, name, filename) {
  const value = optionValue(options, settings, name) ?? parse("{}");
  if (kind(value) !== "object") { throw join([filename, ": ", name, " must map exported names to ABI types"], ""); }
  return value;
}

export function libraryOptions(settings, options, filename) {
  const selected = optionValue(options, settings, "projectKind");
  const projectKind = selected === null ? "auto" : asString(selected);
  if (projectKind !== "auto" && projectKind !== "shared-library") {
    throw join([filename, ": Unknown project kind '", projectKind ?? "", "'"], "");
  }
  const enabled = projectKind === "shared-library";
  const caught = optionValue(options, settings, "catchExportErrors");
  const checked = caught === null ? false : asBoolean(caught);
  if (checked === null || (checked && !enabled)) {
    throw join([filename, ": catchExportErrors must be a boolean and requires a shared-library project when enabled"], "");
  }
  if (!enabled) { return emptyLibrary(); }
  return { enabled, checked: checked ?? false, parameters: layoutMap(settings, options, "exportParameters", filename),
    returns: layoutMap(settings, options, "exportReturns", filename) };
}
