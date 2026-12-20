export const runtimeArchiveData = `
fn archive_pack_rows(rows: &V, operation: &str) -> Vec<u8> {
    let mut builder = jayess_tar::Builder::new(Vec::new());
    let mut paths = BTreeSet::new();
    with_items(rows, |rows| {
        for row in rows {
            let V::Record(fields) = row else { fault("Tar entries require fixed objects"); };
            let fields = fields.borrow();
            let path = text(fields.get("path").unwrap_or_else(|| fault("Tar entries require a path")));
            if !fields.keys().all(|key| matches!(key.as_str(), "path" | "type" | "mode" | "mtime" | "text" | "bytes")) {
                fault(&format!("{operation}: unexpected tar entry field"));
            }
            let directory = match fields.get("type").map_or("file", text) {
                "directory" => true,
                "file" => false,
                _ => fault(&format!("{operation}: unsupported entry type")),
            };
            let mode = fields.get("mode").map_or(if directory { 493.0 } else { 420.0 }, number);
            let mtime = fields.get("mtime").map_or(0.0, number);
            let body = match (directory, fields.get("text"), fields.get("bytes")) {
                (_, None, None) => Vec::new(),
                (true, _, _) => fault(&format!("{operation}: directory entries cannot have a body")),
                (false, Some(value), None) => text(value).as_bytes().to_vec(),
                (false, None, Some(value)) => borrow_bytes(value).clone(),
                (false, Some(_), Some(_)) => fault(&format!("{operation}: expected text or bytes for a tar entry")),
            };
            if !paths.insert(path.to_owned()) { fault(&format!("{operation}: duplicate entry path")); }
            io_result(tar_append(&mut builder, path, directory, mode, mtime, &body), operation);
        }
    });
    io_result(builder.into_inner(), operation)
}

fn archive_entries(bytes: &[u8], operation: &str) -> V {
    let entries = io_result(tar_extract(bytes), operation);
    V::sequence(entries.into_iter().map(|entry| {
        let kind = V::text(entry.kind());
        let size = V::Number(entry.bytes.len() as f64);
        let text = std::str::from_utf8(&entry.bytes).map_or(V::Null, V::text);
        V::record(vec![("path", V::text(entry.path)), ("mode", V::Number(entry.mode.into())), ("size", size),
            ("bytes", V::bytes(entry.bytes)), ("text", text), ("type", kind), ("mtime", V::Number(entry.mtime as f64))])
    }).collect())
}

pub fn archive_createTar(args: Vec<V>) -> V { V::bytes(archive_pack_rows(&args[0], "archive.createTar")) }

pub fn archive_extractTar(args: Vec<V>) -> V {
    archive_entries(&borrow_bytes(&args[0]), "archive.extractTar")
}

pub fn archive_writeTarSync(args: Vec<V>) -> V {
    let operation = "archive.writeTarSync";
    io_result(std::fs::write(text(&args[0]), archive_pack_rows(&args[1], operation)), operation);
    V::Null
}

pub fn archive_readTarSync(args: Vec<V>) -> V {
    let operation = "archive.readTarSync";
    archive_entries(&io_result(std::fs::read(text(&args[0])), operation), operation)
}

macro_rules! deferred_archive {
    ($($async:ident => $sync:ident),+ $(,)?) => {
        $(pub fn $async(args: Vec<V>) -> V { captured_task(args, |args| async move { $sync(args) }) })+
    };
}
deferred_archive! { archive_writeTar => archive_writeTarSync, archive_readTar => archive_readTarSync }
`;
