import { emitDeflate, emitInflate } from "./stored-deflate.js";

export const compressionRuntime = `
${emitDeflate}
${emitInflate}

fn gzip_crc32(bytes: &[u8]) -> u32 {
    let mut crc = u32::MAX;
    for &byte in bytes {
        crc ^= u32::from(byte);
        for _ in 0..8 {
            crc = (crc >> 1) ^ (0xedb88320 & 0u32.wrapping_sub(crc & 1));
        }
    }
    !crc
}

fn compress_deflate_data(input: &[u8], gzip: bool) -> Vec<u8> {
    let mut output = Vec::new();
    if gzip { output.extend([31, 139, 8, 0, 0, 0, 0, 0, 0, 255]); }
    deflate(input, &mut output);
    if gzip {
        output.extend(gzip_crc32(input).to_le_bytes());
        output.extend((input.len() as u32).to_le_bytes());
    }
    output
}

fn compress_inflate_data(input: &[u8], gzip: bool) -> Result<Vec<u8>, &'static str> {
    if !gzip { return inflate(input); }
    if input.len() < 18 || !input.starts_with(&[31, 139, 8, 0]) {
        return Err("invalid or unsupported gzip header");
    }
    let (body, trailer) = input[10..].split_at(input.len() - 18);
    let output = inflate(body)?;
    if trailer[..4] != gzip_crc32(&output).to_le_bytes() { return Err("invalid gzip checksum"); }
    if trailer[4..] != (output.len() as u32).to_le_bytes() { return Err("invalid gzip size"); }
    Ok(output)
}
`;
