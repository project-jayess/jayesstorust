export const markdownRender = `
fn markdown_render(tokens: Vec<MarkdownToken>) -> String {
    let inline = |text: &str, output: &mut String| {
        let link = text.split_once('[').and_then(|(prefix, tail)| {
            let (label, tail) = tail.split_once("](")?;
            let (href, suffix) = tail.split_once(')')?;
            Some((prefix, label, href, suffix))
        });
        if let Some((prefix, label, href, suffix)) = link {
            html_escape(prefix, false, output);
            output.push_str("<a href=\\"");
            html_escape(href, true, output);
            output.push_str("\\">");
            html_escape(label, false, output);
            output.push_str("</a>");
            html_escape(suffix, false, output);
        } else {
            html_escape(text, false, output);
        }
    };
    let mut output = String::new();
    let mut list = false;
    for token in tokens {
        let item = matches!(token, MarkdownToken::Item(_));
        if item && !list { output.push_str("<ul>"); }
        if list && !item { output.push_str("</ul>"); }
        list = item;
        let (tag, text) = match token {
            MarkdownToken::Heading(level, text) => (["h1", "h2", "h3", "h4", "h5", "h6"][level - 1], text),
            MarkdownToken::Paragraph(text) => ("p", text),
            MarkdownToken::Item(text) => ("li", text),
            MarkdownToken::Code(_, text) => {
                output.push_str("<pre><code>");
                html_escape(&text, false, &mut output);
                output.push_str("</code></pre>");
                continue;
            }
        };
        output.push('<'); output.push_str(tag); output.push('>');
        inline(&text, &mut output);
        output.push_str("</"); output.push_str(tag); output.push('>');
    }
    if list { output.push_str("</ul>"); }
    output
}
`;
