export const htmlTextRuntime = `
fn html_escape(text: &str, attribute: bool, output: &mut String) {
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
}

fn html_escaped(text: &str, attribute: bool) -> String {
    let mut output = String::new();
    html_escape(text, attribute, &mut output);
    output
}
`;
