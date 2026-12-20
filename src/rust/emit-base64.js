import { base64Decoding } from "./base64-decoding.js";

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
    ${base64Decoding}
    base64_decode_text(&(${text})).unwrap_or_else(|_| { ${fail} })
  }`;
}
