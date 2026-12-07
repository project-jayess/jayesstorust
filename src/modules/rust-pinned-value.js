import { rustSharedPointer } from "./rust-shared-pointer.js";

export function rustPinnedValue(type) {
  const match = /^(&(?:'static )?)?(?:(?:std|core)::pin::)?Pin<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, pointerType] = match;
  const shared = rustSharedPointer(pointerType);
  const box = /^(?:(?:std|alloc)::boxed::)?Box<(.+)>$/u.exec(pointerType);
  const inner = shared?.inner ?? box?.[1];
  if (!inner || inner.includes("&") || shared?.borrowed ||
      inner === "str" || (inner.startsWith("[") && !/;\s*\d+\]$/u.test(inner))) return undefined;
  const pointer = shared?.pointer ?? "std::boxed::Box";
  return { inner, borrowed: Boolean(reference), constructor: `${pointer}::pin`, pinned: true };
}
