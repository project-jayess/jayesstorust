export function emitRustBorrowedTextItem(type) {
  return `|entry| ${emitRustBorrowedTextEntry(type, "entry")}`;
}

export function emitRustBorrowedTextEntry({ slice, optional }, entry) {
  const convert = (text) => slice ? `${slice}::new::<str>(${text})` : text;
  if (!optional) return convert(`${entry}.as_ref()`);
  const text = `${entry}.as_deref()`;
  return slice ? `${text}.map(|value| ${convert("value")})` : text;
}
