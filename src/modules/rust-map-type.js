import { rustCollectionArguments } from "./rust-collection-arguments.js";

export function rustMapType(type) {
  const match = /^(&(?:'static )?)?(?:std::collections::)?(BTreeMap|HashMap)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, map, argumentsText] = match;
  const fields = rustCollectionArguments(argumentsText, 2, map === "HashMap");
  if (!fields) return undefined;
  const [key, value] = fields;
  return { map, key, value, borrowed: Boolean(reference) };
}
