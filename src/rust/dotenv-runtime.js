export const dotenvRuntime = `
fn parse_dotenv(input: &str) -> Result<std::collections::BTreeMap<&str, &str>, String> {
    let mut values = std::collections::BTreeMap::new();
    for (index, line) in input.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') { continue; }
        let (key, value) = config_assignment(line)
            .ok_or_else(|| format!("dotenv.parse: invalid assignment on line {}", index + 1))?;
        values.insert(key, value);
    }
    Ok(values)
}

fn format_dotenv<K: AsRef<str>, V: AsRef<str>>(
    pairs: &std::collections::BTreeMap<K, V>,
) -> Result<String, &'static str> {
    let mut output = String::new();
    write_config_pairs(&mut output, pairs, &['#'], "dotenv.stringify: key or value cannot be represented")?;
    output.pop();
    Ok(output)
}
`;
