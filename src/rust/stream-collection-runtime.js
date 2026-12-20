export const streamCollectionRuntime = `
enum StreamReadLimit { All, Prefix(usize), Complete(usize) }

fn read_stream_data(mut source: impl std::io::Read, limit: StreamReadLimit) -> std::io::Result<Vec<u8>> {
    use std::io::Read as _;
    let mut bytes = Vec::new();
    match limit {
        StreamReadLimit::All => source.read_to_end(&mut bytes)?,
        StreamReadLimit::Prefix(maximum) => source.take(maximum as u64).read_to_end(&mut bytes)?,
        StreamReadLimit::Complete(maximum) => {
            let count = source.take(maximum as u64 + 1).read_to_end(&mut bytes)?;
            if count > maximum { return Err(std::io::Error::other("byte limit exceeded")); }
            count
        }
    };
    Ok(bytes)
}

fn decode_stream_text(bytes: Vec<u8>) -> std::io::Result<String> {
    String::from_utf8(bytes).map_err(|_| std::io::Error::other("invalid UTF-8"))
}
`;
