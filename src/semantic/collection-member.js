import { joinTypes, nullable, sameType, sequenceType, valueAlternatives } from "./value-types.js";
import { closedDataValues, collectionDataElements } from "./container-data-values.js";

const dataElementTypes = collectionDataElements.flatMap((element) => [element, nullable(element)]);

const members = [
  "null", "boolean", "number", "string", "bytes", ...closedDataValues,
  "cancellationToken", "timerToken", "watchHandle", "fileReadStream", "fileWriteStream",
  "tcpSocket", "tcpListener", "processHandle", "subprocessStream",
  "hashHandle", "kvHandle", "skiaAnimation", "skiaScene",
  ...dataElementTypes.map((element) => ({ kind: "dictionary", element })),
  { kind: "vector", element: "number" },
  ...dataElementTypes.map(sequenceType),
];
export const collectionMemberDescription =
  "scalars, markup, byte buffers, parsed JSON values, validation schemas, dates, cancellation tokens, timer tokens, filesystem watchers, file streams, " +
  "TCP sockets, polling TCP listeners, subprocess handles, subprocess readers, regular expressions, incremental hashes, " +
  "key-value stores, Skia animations, Skia scenes, resizable numeric arrays, or dictionaries and immutable sequences " +
  "of strings, numbers, booleans, byte buffers, markup, parsed JSON values, validation schemas, dates, or regular expressions with optional null entries";
export const collectionMember = joinTypes(members);
export const isCollectionMember = (type) =>
  valueAlternatives(type).every((member) => members.some((accepted) => sameType(member, accepted)));

export function collectionItems(type) {
  if (type?.kind === "array") return type.fields.map(([, item]) => item);
  if (["sequence", "vector"].includes(type?.kind)) return [type.element];
  return null;
}

export function collectionItemAlternatives(type) {
  const items = valueAlternatives(type).map(collectionItems);
  return items.includes(null) ? null : items.flat();
}
