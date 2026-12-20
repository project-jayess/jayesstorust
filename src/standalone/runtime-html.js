import { join } from "jayess:array";
import { htmlTextRuntime } from "../rust/html-text-runtime.js";
import { htmlSanitizeRuntime } from "../rust/html-sanitize-runtime.js";
import { htmlTagRuntime } from "../rust/html-tag-runtime.js";

export function runtimeHtml() {
  return join([htmlTextRuntime, htmlSanitizeRuntime, htmlTagRuntime, `
pub fn html_escapeText(args: Vec<V>) -> V { V::text(html_escaped(text(&args[0]), false)) }
pub fn html_escapeAttribute(args: Vec<V>) -> V { V::text(html_escaped(text(&args[0]), true)) }
pub fn html_sanitizeSubset(args: Vec<V>) -> V { V::text(html_sanitize(text(&args[0]))) }

pub fn html_fragment(args: Vec<V>) -> V {
    with_items(&args[0], |children| V::text(children.iter().map(text).collect::<String>()))
}

pub fn html_tag(args: Vec<V>) -> V {
    with_object_fields(&args[1], |attributes| with_items(&args[2], |children| {
        let attributes = attributes.iter().map(|(key, value)| (key.as_str(), text(value)));
        let rendered = html_tag_data(text(&args[0]), attributes, children.iter().map(text));
        V::text(rendered.unwrap_or_else(|message| fault(message)))
    }))
}
`], "");
}
