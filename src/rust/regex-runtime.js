export const regexDependency = { name: "regex", alias: "jayess_regex", location: { version: "=1.12.2" } };

export const regexBuilder = `
fn build_regex(pattern: &str, flags: &str) -> Result<jayess_regex::Regex, String> {
    let invalid = "regex.create: expected unique flags i, m, or s";
    let mut seen = 0;
    for flag in flags.bytes() {
        let bit = match flag { b'i' => 1, b'm' => 2, b's' => 4, _ => return Err(invalid.into()) };
        if seen & bit != 0 { return Err(invalid.into()); }
        seen |= bit;
    }
    jayess_regex::RegexBuilder::new(pattern)
        .case_insensitive(seen & 1 != 0).multi_line(seen & 2 != 0).dot_matches_new_line(seen & 4 != 0)
        .build().map_err(|error| format!("regex.create: {error}"))
}
`;

export const regexReplacement = `
fn replace_regex(pattern: &jayess_regex::Regex, text: &str, replacement: &str, first: bool) -> String {
    if first { pattern.replace(text, replacement).into_owned() }
    else { pattern.replace_all(text, replacement).into_owned() }
}
`;
