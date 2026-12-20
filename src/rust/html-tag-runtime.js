export const htmlTagRuntime = `
fn html_tag_data<'a>(
    name: &str,
    attributes: impl IntoIterator<Item = (&'a str, &'a str)>,
    children: impl IntoIterator<Item = &'a str>,
) -> Result<String, &'static str> {
    fn valid(name: &str) -> bool {
        !name.is_empty() && name.bytes().all(|byte|
            byte.is_ascii_alphanumeric() || matches!(byte, b':' | b'_' | b'-'))
    }

    let invalid = "html.tag: invalid tag or attribute name";
    if !valid(name) { return Err(invalid); }
    let mut output = String::new();
    output.push('<');
    output.push_str(name);
    for (key, value) in attributes {
        if !valid(key) { return Err(invalid); }
        output.push(' ');
        output.push_str(key);
        output.push_str("=\\"");
        html_escape(value, true, &mut output);
        output.push('"');
    }
    output.push('>');
    output.extend(children);
    output.push_str("</");
    output.push_str(name);
    output.push('>');
    Ok(output)
}
`;
