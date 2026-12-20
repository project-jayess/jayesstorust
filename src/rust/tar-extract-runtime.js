export const tarExtractRuntime = `
struct TarEntry {
    path: String,
    mode: u32,
    mtime: u64,
    bytes: Vec<u8>,
    directory: bool,
}

impl TarEntry {
    fn kind(&self) -> &'static str { if self.directory { "directory" } else { "file" } }
}

fn tar_extract(bytes: &[u8]) -> std::io::Result<Vec<TarEntry>> {
    let invalid = |message| std::io::Error::new(std::io::ErrorKind::InvalidData, message);
    if bytes.len() < 1024 || bytes.len() % 512 != 0 ||
        bytes[bytes.len() - 1024..].iter().any(|byte| *byte != 0) {
        return Err(invalid("invalid tar framing"));
    }
    let mut archive = jayess_tar::Archive::new(bytes);
    let mut paths = std::collections::BTreeSet::new();
    let mut entries = Vec::new();
    for entry in archive.entries()?.raw(true) {
        let mut entry = entry?;
        let kind = entry.header().entry_type();
        let directory = kind.is_dir();
        if !kind.is_file() && !directory { return Err(invalid("unsupported entry type")); }
        let raw = entry.path_bytes();
        let path = std::str::from_utf8(&raw).map_err(std::io::Error::other)?;
        let path = if directory { path.strip_suffix('/').unwrap_or(path) } else { path };
        if !valid_path(path) || !paths.insert(path.to_owned()) { return Err(invalid("invalid or duplicate entry path")); }
        let path = path.to_owned();
        let size = entry.size();
        if directory && size != 0 { return Err(invalid("directory entries cannot have a body")); }
        let mode = entry.header().mode()?;
        let mtime = entry.header().mtime()?;
        let mut bytes = Vec::new();
        std::io::Read::read_to_end(&mut entry, &mut bytes)?;
        if bytes.len() as u64 != size { return Err(invalid("truncated entry payload")); }
        entries.push(TarEntry { path, mode, mtime, bytes, directory });
    }
    Ok(entries)
}
`;
