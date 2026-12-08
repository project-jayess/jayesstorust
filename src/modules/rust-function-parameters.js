import { substituteRustAlias } from "./rust-alias-parameters.js";
import { rustConstParameter } from "./rust-const-parameter.js";
import { eraseRustSignatureLifetimes, rustLifetimeParameters } from "./rust-signature-lifetimes.js";
import { splitRustTypeList } from "./rust-tuple-types.js";

export function rustFunctionParameters(generics, whereClause) {
  const fields = generics === undefined ? [] : splitRustTypeList(generics);
  if (!fields || (generics !== undefined && !fields.length)) return undefined;
  const constants = [];
  const borrows = [];
  for (const field of fields) {
    const name = /^const\s+([A-Za-z_]\w*)\s*:\s*usize$/u.exec(field)?.[1];
    if (name) constants.push({ name });
    else borrows.push(field);
  }
  if (new Set(constants.map(({ name }) => name)).size !== constants.length) return undefined;
  const lifetimes = rustLifetimeParameters(borrows.length ? borrows.join(",") : undefined, whereClause);
  if (!lifetimes) return undefined;
  const symbols = constants.map((_, index) => rustConstParameter(index));
  return {
    constants: constants.map(({ name }) => name),
    prepare(source) {
      const typed = eraseRustSignatureLifetimes(source, lifetimes);
      return constants.length ? substituteRustAlias(typed, constants, symbols, 64 * 1024) : typed;
    },
  };
}
