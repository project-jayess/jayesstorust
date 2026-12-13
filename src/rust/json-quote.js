export const jsonQuote = `
fn _jayess_json_quote(value: &str, output: &mut String) {
    use std::fmt::Write as _;
    const ESCAPE: char = 92_u8 as char;
    output.push('"');
    for ch in value.chars() {
        match ch {
            '"' | ESCAPE => {
                output.push(ESCAPE);
                output.push(ch);
            }
            ch if (ch as u32) < 32 => {
                output.push(ESCAPE);
                write!(output, "u{:04x}", ch as u32).unwrap();
            }
            ch => output.push(ch),
        }
    }
    output.push('"');
}
`;
