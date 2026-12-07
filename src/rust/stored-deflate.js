export const emitDeflate = `
  fn deflate(input: &[u8], output: &mut Vec<u8>) {
    let mut blocks = input.chunks(u16::MAX.into()).peekable();
    if input.is_empty() { output.extend([1, 0, 0, 255, 255]); }
    while let Some(block) = blocks.next() {
      let size = block.len() as u16;
      output.push(u8::from(blocks.peek().is_none()));
      output.extend(size.to_le_bytes());
      output.extend((!size).to_le_bytes());
      output.extend_from_slice(block);
    }
  }
`;

export const emitInflate = `
  fn inflate(mut input: &[u8]) -> Result<Vec<u8>, &'static str> {
    let mut output = Vec::new();
    loop {
      let (header, data) = input.split_first().ok_or("missing DEFLATE block header")?;
      if header & 6 != 0 { return Err("unsupported DEFLATE block type"); }
      let (lengths, data) = data.split_at_checked(4).ok_or("truncated DEFLATE lengths")?;
      let size = u16::from_le_bytes([lengths[0], lengths[1]]);
      let complement = u16::from_le_bytes([lengths[2], lengths[3]]);
      if size != !complement { return Err("invalid DEFLATE length complement"); }
      let (block, rest) = data.split_at_checked(size.into()).ok_or("truncated DEFLATE block")?;
      output.extend_from_slice(block);
      if header & 1 != 0 {
        return if rest.is_empty() { Ok(output) } else { Err("trailing DEFLATE data") };
      }
      input = rest;
    }
  }
`;
