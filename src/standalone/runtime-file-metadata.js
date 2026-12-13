export function runtime_file_metadata() {
  return `
fn file_metadata(path: &str, follow: bool) -> io::Result<WorkerValue> {
    let result = if follow { fs::metadata(path) } else { fs::symlink_metadata(path) };
    let data = match result {
        Ok(data) => Some(data),
        Err(error) if error.kind() == io::ErrorKind::NotFound => None,
        Err(error) => return Err(error),
    };
    let mut fields = vec![
        ("exists", WorkerValue::Bool(data.is_some())),
        ("isFile", WorkerValue::Bool(data.as_ref().is_some_and(|item| item.is_file()))),
        ("isDirectory", WorkerValue::Bool(data.as_ref().is_some_and(|item| item.is_dir()))),
        ("size", WorkerValue::Number(data.as_ref().filter(|item| item.is_file()).map_or(0, |item| item.len()) as f64)),
    ];
    if !follow {
        fields.push(("isSymbolicLink", WorkerValue::Bool(data.is_some_and(|item| item.file_type().is_symlink()))));
    }
    Ok(WorkerValue::Record(fields.into_iter().map(|(key, value)| (key.to_owned(), value)).collect()))
}

fn file_path_text(value: std::ffi::OsString) -> io::Result<WorkerValue> {
    value.into_string().map(WorkerValue::Text)
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "path is not UTF-8"))
}

fn file_list(path: &str) -> io::Result<WorkerValue> {
    let mut names = fs::read_dir(path)?
        .map(|entry| entry.map(|entry| entry.file_name()))
        .collect::<io::Result<Vec<_>>>()?;
    names.sort();
    names.into_iter().map(file_path_text).collect::<io::Result<_>>().map(WorkerValue::Array)
}
`;
}
