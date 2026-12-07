const alphabet = 'b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"';

export function base64Encode(bytes) {
  return `{
    let alphabet = ${alphabet};
    let mut text = String::new();
    for chunk in ${bytes}.chunks(3) {
      let a = chunk[0];
      let b = chunk.get(1).copied().unwrap_or(0);
      let c = chunk.get(2).copied().unwrap_or(0);
      text.push(alphabet[(a >> 2) as usize] as char);
      text.push(alphabet[(((a & 3) << 4) | (b >> 4)) as usize] as char);
      text.push(if chunk.len() > 1 { alphabet[(((b & 15) << 2) | (c >> 6)) as usize] as char } else { '=' });
      text.push(if chunk.len() > 2 { alphabet[(c & 63) as usize] as char } else { '=' });
    }
    text
  }`;
}

export function base64Decode(text, fail) {
  return `{
    let input = ${text}.as_bytes();
    if input.len() % 4 != 0 { ${fail} }
    let digit = |symbol| ${alphabet}.iter().position(|&byte| byte == symbol)
      .map(|index| index as u8).unwrap_or_else(|| { ${fail} });
    let mut bytes = Vec::new();
    let mut groups = input.chunks_exact(4).peekable();
    while let Some(group) = groups.next() {
      let a = digit(group[0]);
      let b = digit(group[1]);
      bytes.push((a << 2) | (b >> 4));
      if group[2] == b'=' {
        if group[3] != b'=' || groups.peek().is_some() || b & 15 != 0 { ${fail} }
        break;
      }
      let c = digit(group[2]);
      bytes.push((b << 4) | (c >> 2));
      if group[3] == b'=' {
        if groups.peek().is_some() || c & 3 != 0 { ${fail} }
        break;
      }
      bytes.push((c << 6) | digit(group[3]));
    }
    bytes
  }`;
}
