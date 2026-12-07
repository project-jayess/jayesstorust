import { applyTraversalCallback, emitCallbackTraversal } from "./emit-callback-traversal.js";

export function emitIterCallback(operation, [source, callback, initial], [iterator, signature, accumulator], values) {
  const element = iterator.element;
  const setup = `let iterator = ${source}; let callback = ${callback};
    ${initial === undefined ? "" : `let initial = ${initial};`}`;
  const apply = (item, state) => {
    const available = [[item, element]];
    if (state) available.unshift([state, accumulator]);
    return applyTraversalCallback(signature, available, state && accumulator);
  };
  const body = emitCallbackTraversal(operation.slice("iter.".length), values("iterator"), {
    element, result: signature.result, apply,
  });
  return `{ ${setup} ${body} }`;
}
