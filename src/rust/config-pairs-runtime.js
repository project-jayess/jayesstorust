export const configPairsRuntime = `
fn config_assignment(line: &str) -> Option<(&str, &str)> {
    let (key, value) = line.split_once('=')?;
    let key = key.trim();
    (!key.is_empty()).then(|| (key, value.trim()))
}

fn write_config_pairs<K: AsRef<str>, V: AsRef<str>>(
    output: &mut String,
    pairs: &std::collections::BTreeMap<K, V>,
    blocked: &[char],
    message: &'static str,
) -> Result<(), &'static str> {
    for (key, value) in pairs {
        let (key, value) = (key.as_ref(), value.as_ref());
        if key.is_empty() || key.trim() != key || key.starts_with(blocked)
            || key.contains(['=', '\\r', '\\n']) || value.trim() != value || value.contains(['\\r', '\\n']) {
            return Err(message);
        }
        output.push_str(key);
        output.push('=');
        output.push_str(value);
        output.push('\\n');
    }
    Ok(())
}
`;
