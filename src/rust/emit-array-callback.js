import { collectionItemAlternatives } from "../semantic/collection-member.js";
import { joinTypes } from "../semantic/value-types.js";
import { emitArraySnapshot } from "./emit-array-items.js";
import { applyTraversalCallback, emitCallbackTraversal } from "./emit-callback-traversal.js";

export function emitArrayCallback(operation, [source, callback, initial], [input, signature, accumulator]) {
  const element = joinTypes(collectionItemAlternatives(input));
  const apply = (item, state) => {
    const available = [[item, element], ["index as f64", "number"], ["source.clone()", input]];
    if (state) available.unshift([state, accumulator]);
    return applyTraversalCallback(signature, available, state && accumulator);
  };
  const body = emitCallbackTraversal(operation.slice("array.".length), "output.into_iter().enumerate()", {
    indexed: true, element, result: signature.result, apply,
  });
  return `{ let source = ${source}; let callback = ${callback};
    ${initial === undefined ? "" : `let initial = ${initial};`}
    let snapshot_source = source.clone();
    let output = ${emitArraySnapshot("snapshot_source", input, element)};
    ${body}
  }`;
}
