const mapViews = new Map([
  ["Iter", (key, value) => `(${key},${value})`],
  ["Keys", (key) => key],
  ["Values", (_, value) => value],
]);

const collectionIterator = /^std::collections::(btree_map|hash_map|binary_heap|btree_set|hash_set|linked_list|vec_deque)::(Into)?(Iter|Keys|Values)$/u;

export function rustCollectionIteratorItem(type, fields) {
  const matched = collectionIterator.exec(type);
  if (!matched || !fields) return undefined;
  const [, collection, owned, view] = matched;
  if (!owned && fields[0] !== "'static") return undefined;
  const items = owned ? fields : fields.slice(1).map((item) => `&'static ${item}`);
  if (collection === "btree_map" || collection === "hash_map") {
    return items.length === 2 ? mapViews.get(view)(...items) : undefined;
  }
  return view === "Iter" && items.length === 1 ? items[0] : undefined;
}
