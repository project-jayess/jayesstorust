import { quotedString } from "./value-types.js";

export function emitWebguiBundle({ entry, files }) {
  const page = entry === null ? "None" : `Some(${quotedString(entry)})`;
  const assets = files.map(({ key, name, format }) =>
    `(${quotedString(key)}, (${quotedString(format)}, include_bytes!(${quotedString(name)})))`);
  return `(${page}, vec![${assets.join(", ")}])`;
}
