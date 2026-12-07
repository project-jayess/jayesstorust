import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitDeflate, emitInflate } from "./stored-deflate.js";

const crc32 = `
  fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = u32::MAX;
    for &byte in bytes {
      crc ^= u32::from(byte);
      for _ in 0..8 {
        crc = (crc >> 1) ^ (0xedb88320 & 0u32.wrapping_sub(crc & 1));
      }
    }
    !crc
  }
`;

export function emitCompress(operation, [input]) {
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const inflate = (data) => `inflate(${data}).unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  const gzip = operation === "compress.gzip";
  const encode = gzip || operation === "compress.deflate";
  const body = encode ? `
    ${emitDeflate}
    let mut output = Vec::new();
    ${gzip ? `output.extend([31, 139, 8, 0, 0, 0, 0, 0, 0, 255]);` : ""}
    deflate(&input, &mut output);
    ${gzip ? `${crc32}
      output.extend(crc32(&input).to_le_bytes());
      output.extend((input.len() as u32).to_le_bytes());` : ""}
  ` : `
    ${emitInflate}
    ${operation === "compress.inflate" ? `let output = ${inflate("&input")};` : `
      ${crc32}
      if input.len() < 18 || !input.starts_with(&[31, 139, 8, 0]) {
        ${fail("invalid or unsupported gzip header")}
      }
      let (body, trailer) = input[10..].split_at(input.len() - 18);
      let output = ${inflate("body")};
      if trailer[..4] != crc32(&output).to_le_bytes() { ${fail("invalid gzip checksum")} }
      if trailer[4..] != (output.len() as u32).to_le_bytes() { ${fail("invalid gzip size")} }
    `}
  `;
  return `{
    let input = ${input};
    let input = input.borrow();
    ${body}
    ${emitBytesValue("output")}
  }`;
}
