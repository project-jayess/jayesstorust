import { splitRustTypeList } from "./rust-tuple-types.js";
import { isRustDisplayError } from "./rust-display-error.js";

export function rustResult(type) {
  const reference = /^&(?:'static )?/u.exec(type)?.[0];
  const borrowed = Boolean(reference);
  const target = reference ? type.slice(reference.length) : type;
  if (/^(?:std|core)::fmt::Result$/u.test(target)) return { success: "()", borrowed };
  const alias = /^(?:::)?std::(?:io::Result|sync::(?:LockResult|TryLockResult))<(.+)>$/u.exec(target);
  if (alias) {
    const types = splitRustTypeList(alias[1]);
    return types?.length === 1 ? { success: types[0], borrowed } : undefined;
  }
  const result = /^(?:(?:std|core)::result::)?Result<(.+)>$/u.exec(target);
  const types = result && splitRustTypeList(result[1]);
  if (types?.length !== 2) return undefined;
  const [success, failure] = types;
  return isRustDisplayError(failure) ? { success, borrowed } : undefined;
}
