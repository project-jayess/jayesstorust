export const tarDirectoryRuntime = `
fn archive_directory(path: &str) -> std::io::Result<jayess_cap_std::fs::Dir> {
    jayess_cap_std::fs::Dir::open_ambient_dir(path, jayess_cap_std::ambient_authority())
}

fn tar_pack_tree(root: &str) -> std::io::Result<Vec<u8>> {
    if root.is_empty() { return Err(std::io::Error::other("expected a nonempty directory path")); }
    let entries = walk_file_tree(root)?;
    let dir = archive_directory(root)?;
    let mut builder = jayess_tar::Builder::new(Vec::new());
    for entry in entries {
        let relative = entry.relative;
        if !valid_path(&relative) { return Err(std::io::Error::other("invalid entry path")); }
        let info = dir.symlink_metadata(&relative)?;
        let (directory, mode, data) = if info.is_dir() { (true, 493.0, Vec::new()) }
            else if info.is_file() { (false, 420.0, dir.read(&relative)?) }
            else { return Err(std::io::Error::other("directory contains an unsupported entry")); };
        tar_append(&mut builder, &relative, directory, mode, 0.0, &data)?;
    }
    builder.into_inner()
}

fn tar_unpack_tree(bytes: &[u8], root: &str) -> std::io::Result<usize> {
    if root.is_empty() { return Err(std::io::Error::other("expected a nonempty directory path")); }
    let entries = tar_extract(bytes)?;
    std::fs::create_dir_all(root)?;
    let dir = archive_directory(root)?;
    let mut created = Vec::new();
    let result = entries.iter().try_for_each(|entry|
        write_entry(&dir, std::path::Path::new(&entry.path), entry.directory, &entry.bytes, &mut created));
    if let Err(error) = result {
        for (path, directory) in created.into_iter().rev() {
            let _ = if directory { dir.remove_dir(path) } else { dir.remove_file(path) };
        }
        return Err(error);
    }
    Ok(entries.len())
}
`;
