export const base64Decoding = `
fn base64_decode_text(text: &str) -> Result<Vec<u8>, ()> {
    let input = text.as_bytes();
    if input.len() % 4 != 0 { return Err(()); }
    let alphabet = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let digit = |symbol| alphabet.iter().position(|&byte| byte == symbol).map(|index| index as u8).ok_or(());
    let mut bytes = Vec::new();
    let mut groups = input.chunks_exact(4).peekable();
    while let Some(group) = groups.next() {
        let a = digit(group[0])?;
        let b = digit(group[1])?;
        bytes.push((a << 2) | (b >> 4));
        if group[2] == b'=' {
            if group[3] != b'=' || groups.peek().is_some() || b & 15 != 0 { return Err(()); }
            break;
        }
        let c = digit(group[2])?;
        bytes.push((b << 4) | (c >> 2));
        if group[3] == b'=' {
            if groups.peek().is_some() || c & 3 != 0 { return Err(()); }
            break;
        }
        bytes.push((c << 6) | digit(group[3])?);
    }
    Ok(bytes)
}
`;
