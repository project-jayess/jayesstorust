export const iniRuntime = `
type IniPairs<T> = std::collections::BTreeMap<T, T>;
type IniSections<T> = std::collections::BTreeMap<T, IniPairs<T>>;

fn parse_ini(input: &str) -> Result<(IniPairs<&str>, IniSections<&str>), String> {
    let mut root = IniPairs::new();
    let mut sections = IniSections::new();
    let mut current = None;
    for (index, line) in input.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with(['#', ';']) { continue; }
        let malformed = || format!("ini.parse: invalid line {}", index + 1);
        if let Some(header) = line.strip_prefix('[') {
            let name = header.strip_suffix(']').map(str::trim).ok_or_else(malformed)?;
            if name.is_empty() || name.contains(['[', ']']) { return Err(malformed()); }
            sections.entry(name).or_default();
            current = Some(name);
        } else {
            let (key, value) = config_assignment(line).ok_or_else(malformed)?;
            let target = if let Some(section) = current { sections.get_mut(section).unwrap() }
                else { &mut root };
            target.insert(key, value);
        }
    }
    if let Some(name) = sections.keys().find(|name| root.contains_key(*name)) {
        return Err(format!("ini.parse: section conflicts with root key {name}"));
    }
    Ok((root, sections))
}

fn format_ini<T: AsRef<str> + std::borrow::Borrow<str> + Ord>(
    mut root: IniPairs<T>,
    mut sections: IniSections<T>,
) -> Result<String, &'static str> {
    let invalid = "ini.stringify: key, value, or section cannot be represented";
    if let Some(pairs) = sections.remove("") { root.extend(pairs); }
    if sections.keys().any(|name| root.contains_key::<str>(name.as_ref())) { return Err(invalid); }
    let mut output = String::new();
    let blocked = ['[', '#', ';'];
    write_config_pairs(&mut output, &root, &blocked, invalid)?;
    for (name, pairs) in sections {
        let name = name.as_ref();
        if name.trim() != name || name.contains(['[', ']', '\\r', '\\n']) { return Err(invalid); }
        output.push('[');
        output.push_str(name);
        output.push_str("]\\n");
        write_config_pairs(&mut output, &pairs, &blocked, invalid)?;
    }
    Ok(output)
}
`;
