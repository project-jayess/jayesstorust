import { rustNativeTextSlice } from "./rust-native-text-type.js";
import { splitRustTypeList } from "./rust-tuple-types.js";

const guardType = /^(&(?:'static )?)?(?:::)?(?:(?:std|core)::cell::(?:Ref|RefMut)|std::sync::(?:MutexGuard|RwLockReadGuard|RwLockWriteGuard))<(.+)>$/u;

export function rustBorrowGuard(type) {
  const match = guardType.exec(type);
  const fields = match && splitRustTypeList(match[2]);
  if (!fields) return undefined;
  const [first, second] = fields;
  const inner = fields.length === 1 && !first.startsWith("'") ? first
    : fields.length === 2 && /^'(?:_|static)$/u.test(first) ? second : undefined;
  if (!inner) return undefined;
  const sharedView = inner === "str" || Boolean(rustNativeTextSlice(inner))
    || (inner.startsWith("[") && !/;\s*\d+\]$/u.test(inner));
  return { content: sharedView ? `&${inner}` : inner, borrowed: Boolean(match[1]), sharedView };
}
