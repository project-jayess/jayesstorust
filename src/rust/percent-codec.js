export function percentDecoding(form, invalidEscape, invalidText) {
  return `|part: &str| -> String {
    let hex = |byte: u8| (byte as char).to_digit(16);
    let mut bytes = part.bytes();
    let mut decoded = Vec::with_capacity(part.len());
    while let Some(byte) = bytes.next() {
      decoded.push(match byte {
        ${form ? "b'+' => b' '," : ""}
        b'%' => match (bytes.next().and_then(hex), bytes.next().and_then(hex)) {
          (Some(high), Some(low)) => ((high << 4) | low) as u8,
          _ => { ${invalidEscape} },
        },
        byte => byte,
      });
    }
    String::from_utf8(decoded).unwrap_or_else(|_| { ${invalidText} })
  }`;
}

export function percentEncoder(form = false) {
  return `|part: &str, output: &mut String| {
    let hex = b"0123456789ABCDEF";
    for byte in part.bytes() {
      match byte {
        b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => output.push(byte as char),
        ${form ? "b' ' => output.push('+')," : ""}
        _ => {
          output.push('%');
          output.push(hex[(byte >> 4) as usize] as char);
          output.push(hex[(byte & 15) as usize] as char);
        }
      }
    }
  }`;
}
