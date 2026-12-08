import { isRustCopyValue } from "./rust-copy-value.js";
import { rustPinnedValue } from "./rust-pinned-value.js";

const wrappers = new Map([
  ["Reverse", { paths: ["std::cmp", "core::cmp"], constructor: "std::cmp::Reverse" }],
  ["RefCell", { paths: ["std::cell", "core::cell"], constructor: "std::cell::RefCell::new", cell: true }],
  ["Cell", { paths: ["std::cell", "core::cell"], constructor: "std::cell::Cell::new", copyCell: true }],
  ["OnceCell", { paths: ["std::cell", "core::cell"], constructor: "std::cell::OnceCell::from", once: true }],
  ["OnceLock", { paths: ["std::sync"], constructor: "std::sync::OnceLock::from", once: true }],
  ["Mutex", { paths: ["std::sync"], constructor: "std::sync::Mutex::new", reader: "try_lock" }],
  ["RwLock", { paths: ["std::sync"], constructor: "std::sync::RwLock::new", reader: "try_read" }],
]);

export function rustValueWrapper(type) {
  const pinned = rustPinnedValue(type);
  if (pinned) return pinned;
  const match = /^(&(?:'static )?)?(?:(\w+::\w+)::)?(\w+)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, path, name, inner] = match;
  const wrapper = wrappers.get(name);
  if (!wrapper || (path && !wrapper.paths.includes(path)) || inner.includes("&")) return undefined;
  if (wrapper.copyCell && !isRustCopyValue(inner)) return undefined;
  return { ...wrapper, name, inner, input: inner, borrowed: Boolean(reference) };
}
