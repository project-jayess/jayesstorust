const staticStringItems = new Map([
  ["Bytes", "u8"], ["Chars", "char"], ["CharIndices", "(usize,char)"],
  ["Lines", "&'static str"], ["SplitWhitespace", "&'static str"],
  ["SplitAsciiWhitespace", "&'static str"],
]);
const staticPathItems = new Map([
  ["Ancestors", "&'static std::path::Path"],
  ["Components", "std::path::Component<'static>"],
  ["Iter", "&'static std::ffi::OsStr"],
]);

export function rustBorrowedIteratorItem(name, fields) {
  if (fields?.[0] !== "'static") return undefined;
  if (fields.length === 2 && /^(?:std|core)::slice::Iter$/u.test(name)) return `&'static ${fields[1]}`;
  if (fields.length !== 1) return undefined;
  const stringIterator = /^(?:std|core)::str::(\w+)$/u.exec(name)?.[1];
  const pathIterator = /^std::path::(\w+)$/u.exec(name)?.[1];
  return staticStringItems.get(stringIterator) ?? staticPathItems.get(pathIterator);
}
