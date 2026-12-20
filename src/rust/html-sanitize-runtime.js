export const htmlSanitizeRuntime = `
fn html_sanitize(input: &str) -> String {
    fn allowed_href(href: &str) -> bool {
        !href.chars().any(|ch| ch.is_control() || ch.is_whitespace() || matches!(ch, '\\\\' | '<' | '>')) &&
            (["http://", "https://", "#", "mailto:"].iter().any(|prefix| href.starts_with(prefix)) ||
                (href.starts_with('/') && !href.starts_with("//")))
    }

    let mut output = String::new();
    for segment in input.split_inclusive('>') {
        let Some((text, candidate)) = segment.split_once('<') else {
            html_escape(segment, false, &mut output);
            continue;
        };
        html_escape(text, false, &mut output);
        if let Some(tag) = candidate.strip_suffix('>') {
            let name = tag.strip_prefix('/').unwrap_or(tag);
            if matches!(name, "a" | "p" | "ul" | "li" | "pre" | "code" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6") {
                output.push('<');
                output.push_str(tag);
                output.push('>');
                continue;
            }
            if let Some(href) = tag.strip_prefix("a href=\\"").and_then(|rest| rest.strip_suffix('"')) {
                if !href.contains('"') && allowed_href(href) {
                    output.push_str("<a href=\\"");
                    html_escape(href, true, &mut output);
                    output.push_str("\\">");
                    continue;
                }
            }
        }
        output.push_str("&lt;");
        html_escape(candidate, false, &mut output);
    }
    output
}
`;
