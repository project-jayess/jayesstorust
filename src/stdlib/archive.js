import { requireType } from "../semantic/check-expression.js";
import { nullable, recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { capStdDependency } from "./cap-std-dependency.js";

const dependency = { name: "tar", alias: "jayess_tar", location: { version: "=0.4.46", "default-features": false } };
const entries = sequenceType(recordType([
  ["path", "string"], ["mode", "number"], ["size", "number"], ["bytes", "bytes"],
  ["text", nullable("string")], ["type", "string"], ["mtime", "number"],
]));
const allowed = new Map([
  ["path", "string"], ["text", "string"], ["bytes", "bytes"], ["mode", "number"], ["mtime", "number"], ["type", "string"],
]);

function writer(name, file) {
  const result = typedIntrinsic(`archive.${name}`, file ? 2 : 1, (types, args, fail) => {
    if (file) requireType(types[0], "string", args[0], "Archive filenames", fail);
    const index = file ? 1 : 0;
    const type = types[index];
    const items = type?.kind === "array" ? type.fields.map(([, field]) => field)
      : ["sequence", "vector"].includes(type?.kind) ? valueAlternatives(type.element) : null;
    if (!items || !items.every((item) =>
      item?.kind === "record" && !item.sparse && item.fields.some(([field]) => field === "path") &&
      item.fields.every(([field, value]) => allowed.get(field) === value) &&
      item.fields.filter(([field]) => field === "text" || field === "bytes").length <= 1)) {
      fail(args[index], "Tar entries require a string path and optional text, bytes, mode, mtime, or type fields");
    }
    return file ? "null" : "bytes";
  });
  return [name, { ...result, resolveIntrinsic(types, args, fail) {
    return { ...result.resolveIntrinsic(types, args, fail), dependency };
  } }];
}

const read = (name, input) => [name, { intrinsic: `archive.${name}`, parameterTypes: [input], returnType: entries, dependency }];
function directoryOperation(name, parameterTypes, returnType) {
  const target = {
    intrinsic: `archive.${name}`, parameterTypes, returnType, dependencies: [dependency, capStdDependency],
  };
  return [name, { ...target, overloads: new Map([[parameterTypes.length + 1, {
    ...target, parameterTypes: [...parameterTypes, "null"],
  }]]) }];
}

const files = [
  writer("writeTarSync", true), read("readTarSync", "string"),
  directoryOperation("createTarFromDirectorySync", ["string"], "bytes"),
  directoryOperation("extractTarToDirectorySync", ["bytes", "string"], "number"),
];

export const archiveBuiltins = new Map([
  writer("createTar", false), read("extractTar", "bytes"), ...files, ...deferredBuiltins(files),
]);
