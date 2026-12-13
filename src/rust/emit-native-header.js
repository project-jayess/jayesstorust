import { emitNativeTags } from "./native-export-tags.js";
import { nativeIntegerAbi } from "../modules/native-integer-abi.js";
import { cReservedNames, nativeHeaderEnd, nativeHeaderGuard, nativeHeaderOpen, nativeHeaderStart } from "./native-header-text.js";

const cTypes = new Map([
  ["u8", "uint8_t"], ["f64", "double"], ["usize", "size_t"],
]);
const reserved = new Set(cReservedNames.trim().split(/\s+/u));

export function nativeExportName(name) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/u.test(name) && name !== nativeHeaderGuard && !reserved.has(name);
}

function cType(type) {
  if (type === undefined) return "void";
  const pointer = /^\*(const|mut) (.+)$/u.exec(type);
  if (pointer) return `${pointer[1] === "const" ? "const " : ""}${cType(pointer[2])} *`;
  return cTypes.get(type) ?? nativeIntegerAbi(type)?.cType ?? `struct ${type}`;
}

export function emitNativeHeader(structs, exports) {
  const declarations = structs.map(({ name, fields, tags }) => {
    const variants = emitNativeTags(name, tags);
    return `${variants}struct ${name} {\n${fields.map(([field, type]) => `    ${cType(type)} ${field};`).join("\n")}\n};`;
  });
  const prototypes = exports.map(({ name, parameters, result }) =>
    `${cType(result)} ${name}(${parameters.map((type, index) => `${cType(type)} arg_${index}`).join(", ") || "void"});`);
  const sizeInclude = structs.some(({ fields }) => fields.some(([, type]) => type === "usize"))
    ? "#include <stddef.h>\n" : "";
  return `${nativeHeaderStart}${sizeInclude}${nativeHeaderOpen}${[...declarations, prototypes.join("\n")].join("\n\n")}${nativeHeaderEnd}`;
}
