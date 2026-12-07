import { collectionItems } from "../semantic/collection-member.js";
import { joinTypes, nullable, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const dependency = {
  name: "rfd", alias: "jayess_rfd", location: { version: "=0.18.0", "default-features": false },
  target: 'cfg(any(target_os = "windows", target_os = "macos"))',
  support: [{ module: "jayess_dialog", source: new URL("../rust/runtime/dialog.rs", import.meta.url) }],
};
const linuxPortal = {
  name: dependency.name,
  alias: dependency.alias,
  location: { ...dependency.location, features: ["xdg-portal"] },
  target: 'cfg(target_os = "linux")',
};
const dependencies = [dependency, linuxPortal];
const file = nullable("string");
export const dialogFiles = sequenceType("string");
const fields = {
  openFile: ["title", "defaultPath", "filters", "multiple"],
  saveFile: ["title", "defaultPath", "filters", "defaultName"],
  openDirectory: ["title", "defaultPath"],
  message: ["title", "message", "detail", "kind", "buttons"],
};

function isFilter(type) {
  if (type?.kind !== "record" || type.sparse || type.fields.length !== 2) return false;
  const fields = new Map(type.fields);
  return fields.get("name") === "string" && collectionItems(fields.get("extensions"))?.every((item) => item === "string");
}

export const dialogBuiltins = new Map(Object.entries(fields).map(([name, supported]) => {
  const base = typedIntrinsic(`dialog.${name}`, 1, ([options], [arg], fail) => {
    if (options?.kind !== "record" || options.sparse) fail(arg, "Dialog options require a fixed object");
    for (const [key, type] of options.fields) {
      const valid = key === "multiple" ? type === "boolean" : key === "filters"
        ? collectionItems(type)?.flatMap(valueAlternatives).every(isFilter) : type === "string";
      if (!supported.includes(key) || !valid) fail(arg, `Invalid option '${key}' for dialog.${name}`);
    }
    const multiple = options.fields.some(([key]) => key === "multiple");
    return { kind: "asyncTask", result: name === "message" ? "string" : multiple
      ? joinTypes(["null", "string", dialogFiles]) : file };
  });
  return [name, { ...base, resolveIntrinsic(types, args, fail) {
    return { ...base.resolveIntrinsic(types, args, fail), dependencies };
  } }];
}));
