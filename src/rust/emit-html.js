import { iterationPlan } from "../semantic/check-iteration.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { emitHtmlSanitize } from "./emit-html-sanitize.js";

export const htmlEscape = `|text: &str, attribute: bool, output: &mut String| {
  for ch in text.chars() {
    match ch {
      '&' => output.push_str("&amp;"),
      '<' => output.push_str("&lt;"),
      '>' => output.push_str("&gt;"),
      '"' if attribute => output.push_str("&quot;"),
      '\\'' if attribute => output.push_str("&#39;"),
      ch => output.push(ch),
    }
  }
}`;

function appendChildren(type) {
  const plan = iterationPlan("of", type);
  if (plan.iteration.types?.length === 0) return "let _ = children;";
  return `for child in ${emitValueIterator("children", plan.iteration, plan.element)} { output.push_str(&child); }`;
}

export function emitHtml(operation, [first, second, third], types) {
  if (operation === "html.sanitizeSubset") return emitHtmlSanitize(first, htmlEscape);
  if (operation === "html.escapeText" || operation === "html.escapeAttribute") {
    return `{ let text = ${first}; let escape = ${htmlEscape}; let mut output = String::new();
      escape(&text, ${operation === "html.escapeAttribute"}, &mut output);
      std::rc::Rc::<str>::from(output) }`;
  }
  if (operation === "html.fragment") {
    return `{ let children = ${first}; let mut output = String::new(); ${appendChildren(types[0])}
      std::rc::Rc::<str>::from(output) }`;
  }
  const invalid = emitThrow('"html.tag: invalid tag or attribute name"');
  return `{
    let name = ${first}; let input = ${second}; let children = ${third};
    let valid_name = |name: &str| !name.is_empty() &&
      name.bytes().all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b':' | b'_' | b'-'));
    if !valid_name(&name) { ${invalid} }
    let escape = ${htmlEscape};
    let mut output = String::new();
    output.push('<'); output.push_str(&name);
    ${emitStringPairs(types[1])}
    for (key, value) in pairs.iter() {
      if !valid_name(key) { ${invalid} }
      output.push(' '); output.push_str(key); output.push_str("=\\"");
      escape(value, true, &mut output);
      output.push('"');
    }
    output.push('>');
    ${appendChildren(types[2])}
    output.push_str("</"); output.push_str(&name); output.push('>');
    std::rc::Rc::<str>::from(output)
  }`;
}
