export const utf8PipeRuntime = `
fn write_utf8_chunk(
    pending: &mut Vec<u8>, chunk: &[u8], write: impl FnOnce(&[u8]) -> std::io::Result<()>,
) -> std::io::Result<()> {
    pending.try_reserve(chunk.len()).map_err(|_| std::io::Error::other("unable to buffer UTF-8 chunk"))?;
    pending.extend_from_slice(chunk);
    let (valid, malformed) = match std::str::from_utf8(pending) {
        Ok(text) => (text.len(), false),
        Err(error) => (error.valid_up_to(), error.error_len().is_some()),
    };
    if valid != 0 { write(&pending[..valid])?; }
    if malformed { return Err(std::io::Error::other("invalid UTF-8")); }
    pending.drain(..valid);
    Ok(())
}
`;
