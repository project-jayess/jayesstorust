import { join } from "jayess:array";
import { markdownTokens } from "../rust/markdown-tokens.js";
import { markdownRender } from "../rust/markdown-render.js";

export function runtimeMarkdown() {
  return join([markdownTokens, markdownRender, `
fn markdown_tokens(value: &V) -> Vec<MarkdownToken> {
    markdown_parse_tokens(text(value)).unwrap_or_else(|message| fault(&format!("markdown: {message}")))
}

pub fn markdown_tokenize(args: Vec<V>) -> V {
    V::sequence(markdown_tokens(&args[0]).into_iter().map(|token| {
        let (kind, level, language, content) = token.fields();
        V::record(vec![("type", V::text(kind)), ("level", level.map_or(V::Null, V::Number)),
            ("language", language.map_or(V::Null, V::text)), ("text", V::text(content))])
    }).collect())
}

pub fn markdown_toHtml(args: Vec<V>) -> V { V::text(markdown_render(markdown_tokens(&args[0]))) }
pub fn markdown_toSafeHtml(args: Vec<V>) -> V { V::text(html_sanitize(&markdown_render(markdown_tokens(&args[0])))) }
`], "");
}
