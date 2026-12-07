import { collectionItems } from "../semantic/collection-member.js";
import { isAcyclicContainerValue } from "../semantic/container-value-types.js";
import { joinTypes, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const objectFromEntries = typedIntrinsic("object.fromEntries", 1, ([type], [source], fail) => {
  const values = valueAlternatives(type).flatMap((collection) => {
    const items = collectionItems(collection);
    if (!items) fail(source, "object.fromEntries requires an array or immutable sequence");
    return items.flatMap(valueAlternatives).map((pair) => {
      if (pair?.kind !== "array" || pair.fields.length !== 2 || pair.fields[0][1] !== "string") {
        fail(source, "object.fromEntries requires two-item pairs with string keys");
      }
      const value = pair.fields[1][1];
      if (!isAcyclicContainerValue(value)) fail(source, "object.fromEntries values must be safe for acyclic storage");
      return value;
    });
  });
  return { kind: "dictionary", element: joinTypes(values) };
});
