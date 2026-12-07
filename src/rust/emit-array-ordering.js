import { collectionItemAlternatives } from "../semantic/collection-member.js";
import { joinTypes } from "../semantic/value-types.js";
import { emitArraySnapshot } from "./emit-array-items.js";
import { applyTraversalCallback } from "./emit-callback-traversal.js";
import { scalarString } from "./emit-scalar-string.js";

export function emitArrayJoin([source, separator], [input]) {
  const element = joinTypes(collectionItemAlternatives(input));
  const snapshot = emitArraySnapshot("source", input, element);
  return `{ let source = ${source};
    let separator: std::rc::Rc<str> = ${separator ?? 'std::rc::Rc::from(",")'};
    let items = ${snapshot};
    let mut text = String::new();
    for (index, item) in items.into_iter().enumerate() {
      if index != 0 { text.push_str(&separator); }
      text.push_str(&${scalarString("item", element)});
    }
    std::rc::Rc::<str>::from(text)
  }`;
}

function compare(element, signature) {
  const result = applyTraversalCallback(signature, [["(*left).clone()", element], ["(*right).clone()", element]]);
  return `items.sort_by(|left, right| {
    let comparison = ${result};
    if comparison < 0.0 { std::cmp::Ordering::Less }
    else if comparison > 0.0 { std::cmp::Ordering::Greater }
    else { std::cmp::Ordering::Equal }
  });`;
}

export function emitArraySort([source, callback], [input, signature], { element }) {
  const snapshot = emitArraySnapshot("source", input, element);
  return `{ let source = ${source};
    ${callback === undefined ? "" : `let callback = ${callback};`}
    let mut items = ${snapshot};
    ${signature ? compare(element, signature) : `items.sort_by_cached_key(|item| ${scalarString("(*item).clone()", element)});`}
    std::rc::Rc::new(items)
  }`;
}
