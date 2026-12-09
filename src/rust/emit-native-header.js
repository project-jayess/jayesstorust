import { emitNativeTags } from "./native-export-tags.js";
import { nativeIntegerAbi } from "../modules/native-integer-abi.js";

const guard = "JAYESS_GENERATED_LIBRARY_H";
const cTypes = new Map([
  ["u8", "uint8_t"], ["f64", "double"], ["usize", "size_t"],
]);
const reserved = new Set(`
  alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t char16_t char32_t
  class compl concept const consteval constexpr constinit const_cast continue co_await co_return co_yield
  decltype default delete do double dynamic_cast else enum explicit export extern false float for friend
  goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private
  protected public register reinterpret_cast requires restrict return short signed sizeof static
  static_assert static_cast struct switch template this thread_local throw true try typedef typeid
  typename typeof typeof_unqual union unsigned using virtual void volatile wchar_t while xor xor_eq
  _Alignas _Alignof _Atomic _BitInt _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local
  uint8_t size_t
`.trim().split(/\s+/u));

export function nativeExportName(name) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/u.test(name) && name !== guard && !reserved.has(name) &&
    !/^u?int(?:8|16|32|64)_t$/u.test(name);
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
  return `#ifndef ${guard}
#define ${guard}

#include <stdint.h>
${structs.some(({ fields }) => fields.some(([, type]) => type === "usize")) ? "#include <stddef.h>\n" : ""}

#ifdef __cplusplus
extern "C" {
#endif

${[...declarations, prototypes.join("\n")].join("\n\n")}

#ifdef __cplusplus
}
#endif

#endif
`;
}
