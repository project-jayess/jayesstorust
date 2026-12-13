export const walkTreeRuntime = `
struct WalkEntry {
    path: String,
    relative: String,
    kind: &'static str,
}

fn walk_file_tree(path: &str) -> std::io::Result<Vec<WalkEntry>> {
    let root = tree_path(path)?;
    if !std::fs::symlink_metadata(&root)?.is_dir() {
        return Err(invalid_tree_path("expected a directory root"));
    }
    let invalid_text = |message| std::io::Error::new(std::io::ErrorKind::InvalidData, message);
    let mut pending = vec![(root, String::new())];
    let mut entries = Vec::new();
    while let Some((directory, prefix)) = pending.pop() {
        for entry in std::fs::read_dir(directory)? {
            let entry = entry?;
            let kind = entry.file_type()?;
            let path = entry.path();
            let name = entry.file_name().into_string().map_err(|_| invalid_text("entry name is not UTF-8"))?;
            let relative = if prefix.is_empty() { name } else { format!("{prefix}/{name}") };
            let path_text = path.to_str().ok_or_else(|| invalid_text("entry path is not UTF-8"))?.to_owned();
            let label = if kind.is_dir() {
                pending.push((path, relative.clone()));
                "directory"
            } else if kind.is_file() { "file" } else { "other" };
            entries.push(WalkEntry { path: path_text, relative, kind: label });
        }
    }
    entries.sort_unstable_by(|left, right| left.relative.cmp(&right.relative));
    Ok(entries)
}
`;
