export const jsonValueWriter = `
fn _jayess_write_json(
    value: &JayessJson,
    depth: usize,
    output: &mut String,
    quote: &impl Fn(&str, &mut String),
    key_prefix: &impl Fn(&str, usize, &mut bool, &mut String),
    prefix: &impl Fn(usize, &mut bool, &mut String),
    close: &impl Fn(char, usize, bool, &mut String),
) {
    match value {
        JayessJson::Null => output.push_str("null"),
        JayessJson::Boolean(value) => output.push_str(if *value { "true" } else { "false" }),
        JayessJson::Number(value) => output.push_str(&value.to_string()),
        JayessJson::Text(value) => quote(value, output),
        JayessJson::Array(values) => {
            output.push('[');
            let mut first = true;
            for value in values {
                prefix(depth + 1, &mut first, output);
                _jayess_write_json(value, depth + 1, output, quote, key_prefix, prefix, close);
            }
            close(']', depth, first, output);
        }
        JayessJson::Object(values) => {
            output.push('{');
            let mut first = true;
            for (key, value) in values {
                key_prefix(key, depth + 1, &mut first, output);
                _jayess_write_json(value, depth + 1, output, quote, key_prefix, prefix, close);
            }
            close('}', depth, first, output);
        }
    }
}
`;
