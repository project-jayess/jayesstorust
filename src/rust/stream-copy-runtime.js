export function streamCopyRuntime() {
  return `
fn copy_stream_file(source: &str, destination: &str, preserve_permissions: bool) -> std::io::Result<()> {
    let mut reader = std::fs::File::open(source)?;
    let metadata = reader.metadata()?;
    if !metadata.is_file() {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "source must be a regular file"));
    }
    let mut writer = std::fs::OpenOptions::new().write(true).create_new(true).open(destination)?;
    let result = std::io::copy(&mut reader, &mut writer).and_then(|_| {
        if preserve_permissions {
            writer.set_permissions(metadata.permissions())?;
        }
        Ok(())
    });
    if preserve_permissions && result.is_err() {
        drop(writer);
        let _ = std::fs::remove_file(destination);
    }
    result
}
`;
}
