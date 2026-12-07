const preludePaths = new Map([
  ["core::option::Option", "Option"],
  ["std::option::Option", "Option"],
  ["alloc::boxed::Box", "Box"],
  ["std::boxed::Box", "Box"],
  ["alloc::vec::Vec", "Vec"],
  ["std::vec::Vec", "Vec"],
  ["alloc::string::String", "String"],
  ["std::string::String", "String"],
  ...["core", "std"].flatMap((root) =>
    ["Send", "Sync"].map((name) => [`${root}::marker::${name}`, name])),
  ...[
    ["btree_map", "BTreeMap"], ["btree_set", "BTreeSet"],
    ["hash_map", "HashMap"], ["hash_set", "HashSet"],
    ["binary_heap", "BinaryHeap"], ["linked_list", "LinkedList"], ["vec_deque", "VecDeque"],
  ].map(([module, name]) => [`std::collections::${module}::${name}`, `std::collections::${name}`]),
]);
const primitives = new Set([
  "bool", "char", "str", "f32", "f64",
  "i8", "i16", "i32", "i64", "i128", "isize",
  "u8", "u16", "u32", "u64", "u128", "usize",
]);

export function normalizeRustPreludePaths(type) {
  return type.replace(/\s*::\s*/gu, "::").replace(
    /(?<![\w:])(?:::)?((?:alloc|core|std)::(?:\w+::)+(\w+))\b(?!::)/gu,
    (original, path, name) => {
      if (primitives.has(name) && (path === `std::primitive::${name}` || path === `core::primitive::${name}`)) return name;
      return preludePaths.get(path) ?? original;
    },
  );
}
