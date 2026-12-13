import { recordType, sequenceType } from "../semantic/value-types.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { uuidDependency } from "./uuid.js";
import { filesystemJsonBuiltins } from "./filesystem-json.js";

const metadata = recordType([
  ["exists", "boolean"], ["isFile", "boolean"], ["isDirectory", "boolean"], ["size", "number"],
]);
const linkMetadata = recordType([...metadata.fields, ["isSymbolicLink", "boolean"]]);

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `fs.${name}`, parameterTypes, returnType }];

const walkResult = sequenceType(recordType([
  ["path", "string"], ["relativePath", "string"], ["type", "string"],
]));
const [, walk] = operation("walkSync", ["string"], walkResult);
const [, walkWithOptions] = operation("walkSync", ["string", recordType([])], walkResult);

function treeOperation(name, parameters, result) {
  const [, base] = operation(name, parameters, result);
  const [, withOptions] = operation(name, [...parameters, recordType([])], result);
  return [name, { ...base, overloads: new Map([[parameters.length + 1, withOptions]]) }];
}

function temporaryOperation(name, parameterTypes) {
  const [, target] = operation(name, parameterTypes, "string");
  return [name, { ...target, dependency: uuidDependency }];
}

const synchronous = [
  ...filesystemJsonBuiltins,
  operation("existsSync", ["string"], "boolean"),
  operation("readTextSync", ["string"], "string"),
  operation("readBytesSync", ["string"], "bytes"),
  operation("writeTextSync", ["string", "string"], "null"),
  ["writeNewTextSync", {
    ...operation("writeNewTextSync", ["string", "string"], "null")[1],
    overloads: new Map([[3, operation("writeNewTextSync", ["string", "string", "boolean"], "null")[1]]]),
  }],
  operation("writeBytesSync", ["string", "bytes"], "null"),
  operation("appendTextSync", ["string", "string"], "null"),
  operation("appendBytesSync", ["string", "bytes"], "null"),
  operation("createDirectoriesSync", ["string"], "null"),
  operation("createDirectorySync", ["string"], "null"),
  temporaryOperation("tempDirectorySync", ["string"]),
  temporaryOperation("tempFileSync", ["string", "string"]),
  operation("listSync", ["string"], sequenceType("string")),
  operation("renameSync", ["string", "string"], "null"),
  operation("removeSync", ["string"], "null"),
  operation("statSync", ["string"], metadata),
  operation("lstatSync", ["string"], linkMetadata),
  operation("readLinkSync", ["string"], "string"),
  operation("realPathSync", ["string"], "string"),
  operation("copySync", ["string", "string"], "null"),
  treeOperation("copyRecursiveSync", ["string", "string"], "null"),
  treeOperation("removeRecursiveSync", ["string"], "number"),
  ["walkSync", { ...walk, overloads: new Map([[2, walkWithOptions]]) }],
];

export const filesystemBuiltins = new Map([...synchronous, ...deferredBuiltins(synchronous)]);
export const backgroundFilesystemBuiltins = new Map(deferredBuiltins(synchronous, "background"));

