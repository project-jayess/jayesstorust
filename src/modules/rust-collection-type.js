import { rustCollectionArguments } from "./rust-collection-arguments.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { rustStoredTextItem } from "./rust-stored-text-item.js";

const collectionLayouts = new Map([
  ["BTreeSet", { orderedItem: true }],
  ["HashSet", { orderedItem: true, sort: "ascending" }],
  ["BinaryHeap", { orderedItem: true, sort: "descending" }],
  ["LinkedList", {}],
  ["VecDeque", {}],
]);

export function rustCollection(type) {
  const match = /^(&(?:'static )?)?(?:std::collections::)?(\w+)<(.+)>$/u.exec(type);
  const layout = collectionLayouts.get(match?.[2]);
  if (!layout) return undefined;
  const [, reference, name, argumentsText] = match;
  const [item] = rustCollectionArguments(argumentsText, 1, name === "HashSet") ?? [];
  if (!item) return undefined;
  return { ...layout, name, item, borrowed: Boolean(reference), storedText: rustStoredTextItem(item) };
}

export function rustBorrowedTextCollectionItem(type) {
  const collection = rustCollection(type);
  return collection && !collection.borrowed &&
    (collection.storedText || rustBorrowedTextItem(collection.item)) ? collection : undefined;
}
