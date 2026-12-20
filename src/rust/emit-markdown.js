import { emitThrow } from "./emit-exceptions.js";
import { emitHtml } from "./emit-html.js";
import { emitAggregate } from "./emit-object.js";
import { htmlTextRuntime } from "./html-text-runtime.js";
import { markdownRender } from "./markdown-render.js";
import { markdownTokens } from "./markdown-tokens.js";

const tokenRecords = `
  std::rc::Rc::new(tokens.into_iter().map(|token| {
    let (kind, level, language, text) = token.fields();
    ${emitAggregate(["std::rc::Rc::<str>::from(kind)", "level", "language.map(std::rc::Rc::<str>::from)", "std::rc::Rc::<str>::from(text)"])}
  }).collect::<Vec<_>>())
`;

export function emitMarkdown(operation, [input]) {
  const code = `{
    let text = ${input};
    ${markdownTokens}
    let tokens = markdown_parse_tokens(&text).unwrap_or_else(|message| {
      ${emitThrow('format!("markdown: {}", message)')}
    });
    ${operation === "markdown.tokenize" ? tokenRecords : `${htmlTextRuntime} ${markdownRender}
      std::rc::Rc::<str>::from(markdown_render(tokens))`}
  }`;
  return operation === "markdown.toSafeHtml" ? emitHtml("html.sanitizeSubset", [code], []) : code;
}
