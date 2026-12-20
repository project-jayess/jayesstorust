import { iterationPlan } from "../semantic/check-iteration.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { htmlTextRuntime } from "./html-text-runtime.js";
import { htmlSanitizeRuntime } from "./html-sanitize-runtime.js";
import { htmlTagRuntime } from "./html-tag-runtime.js";

function children(type) {
  const plan = iterationPlan("of", type);
  return plan.iteration.types?.length === 0
    ? "std::iter::empty::<std::rc::Rc<str>>()"
    : emitValueIterator("children", plan.iteration, plan.element);
}

export function emitHtml(operation, [first, second, third], types) {
  if (operation === "html.sanitizeSubset") {
    return `{ ${htmlTextRuntime} ${htmlSanitizeRuntime}
      std::rc::Rc::<str>::from(html_sanitize(&(${first}))) }`;
  }
  if (operation === "html.escapeText" || operation === "html.escapeAttribute") {
    return `{ ${htmlTextRuntime}
      std::rc::Rc::<str>::from(html_escaped(&(${first}), ${operation === "html.escapeAttribute"})) }`;
  }
  if (operation === "html.fragment") {
    return `{ let children = ${first}; let mut output = String::new();
      for child in ${children(types[0])} { output.push_str(&child); }
      std::rc::Rc::<str>::from(output) }`;
  }
  return `{
    ${htmlTextRuntime} ${htmlTagRuntime}
    let name = ${first}; let input = ${second}; let children = ${third};
    ${emitStringPairs(types[1])}
    let children: Vec<_> = (${children(types[2])}).collect();
    let output = html_tag_data(&name, pairs.iter().map(|(key, value)| (key.as_ref(), value.as_ref())),
      children.iter().map(|child| child.as_ref())).unwrap_or_else(|message| { ${emitThrow("message")} });
    std::rc::Rc::<str>::from(output)
  }`;
}
