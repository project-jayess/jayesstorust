import { emitThrow } from "./emit-exceptions.js";
import { emitHtml, htmlEscape } from "./emit-html.js";
import { emitAggregate } from "./emit-object.js";
import { markdownTokens } from "./markdown-tokens.js";

const tokenRecords = `
  std::rc::Rc::new(tokens.into_iter().map(|token| {
    let (kind, level, language, text) = match token {
      Token::Heading(level, text) => ("heading", Some(level as f64), None, text),
      Token::Paragraph(text) => ("paragraph", None, None, text),
      Token::Item(text) => ("listItem", None, None, text),
      Token::Code(language, text) => ("code", None, Some(std::rc::Rc::<str>::from(language)), text),
    };
    ${emitAggregate(["std::rc::Rc::<str>::from(kind)", "level", "language", "std::rc::Rc::<str>::from(text)"])}
  }).collect::<Vec<_>>())
`;

const render = `
  let escape = ${htmlEscape};
  let inline = |text: &str, output: &mut String| {
    if let Some((prefix, tail)) = text.split_once('[') {
      if let Some((label, tail)) = tail.split_once("](") {
        if let Some((href, suffix)) = tail.split_once(')') {
          escape(prefix, false, output);
          output.push_str("<a href=\\"");
          escape(href, true, output);
          output.push_str("\\">");
          escape(label, false, output);
          output.push_str("</a>");
          escape(suffix, false, output);
          return;
        }
      }
    }
    escape(text, false, output);
  };
  let mut output = String::new();
  let mut list = false;
  for token in tokens {
    let item = matches!(token, Token::Item(_));
    if item && !list { output.push_str("<ul>"); }
    if list && !item { output.push_str("</ul>"); }
    list = item;
    let (tag, text) = match token {
      Token::Heading(level, text) => (["h1", "h2", "h3", "h4", "h5", "h6"][level - 1], text),
      Token::Paragraph(text) => ("p", text),
      Token::Item(text) => ("li", text),
      Token::Code(_, text) => {
        output.push_str("<pre><code>");
        escape(&text, false, &mut output);
        output.push_str("</code></pre>");
        continue;
      }
    };
    output.push('<'); output.push_str(tag); output.push('>');
    inline(&text, &mut output);
    output.push_str("</"); output.push_str(tag); output.push('>');
  }
  if list { output.push_str("</ul>"); }
  std::rc::Rc::<str>::from(output)
`;

export function emitMarkdown(operation, [input]) {
  const code = `{
    let text = ${input};
    ${markdownTokens}
    let tokens = tokenize(&text).unwrap_or_else(|message| {
      ${emitThrow('format!("markdown: {}", message)')}
    });
    ${operation === "markdown.tokenize" ? tokenRecords : render}
  }`;
  return operation === "markdown.toSafeHtml" ? emitHtml("html.sanitizeSubset", [code], []) : code;
}
