import { base64Decode, base64Encode } from "./emit-base64.js";
import { percentDecoding, percentEncoder } from "./percent-codec.js";

export function encodingExpression(operation, invalid, invalidEscape, invalidText) {
  if (operation === "base64Encode") { return base64Encode("input"); }
  if (operation === "base64Decode") { return base64Decode("input", invalid); }
  if (operation === "uriEncode") {
    return `{
      let encode = ${percentEncoder()};
      let mut output = String::new();
      encode(input, &mut output);
      output
    }`;
  }
  if (operation === "uriDecode") { return `(${percentDecoding(false, invalidEscape, invalidText)})(input)`; }
  if (operation === "hexEncode") {
    return `{
      let mut output = String::new();
      let digits = b"0123456789abcdef";
      for &byte in input {
        output.push(digits[(byte >> 4) as usize] as char);
        output.push(digits[(byte & 15) as usize] as char);
      }
      output
    }`;
  }
  if (operation === "hexDecode") {
    return `{
      if input.len() % 2 != 0 { ${invalid} }
      let digit = |byte: u8| (byte as char).to_digit(16).unwrap_or_else(|| { ${invalid} }) as u8;
      input.as_bytes().chunks_exact(2).map(|pair| (digit(pair[0]) << 4) | digit(pair[1])).collect::<Vec<_>>()
    }`;
  }
  if (operation === "asciiEncode") {
    return `{ if !input.is_ascii() { ${invalid} } input.as_bytes().to_vec() }`;
  }
  if (operation === "asciiDecode") {
    return `{ if !input.is_ascii() { ${invalid} } std::str::from_utf8(input).unwrap().to_owned() }`;
  }
  if (operation === "utf16Encode") { return "input.encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<_>>()"; }
  if (operation === "utf16Decode") {
    return `{
      if input.len() % 2 != 0 { ${invalid} }
      char::decode_utf16(input.chunks_exact(2).map(|pair| u16::from_le_bytes([pair[0], pair[1]])))
        .collect::<Result<String, _>>().unwrap_or_else(|_| { ${invalid} })
    }`;
  }
  throw `Unsupported encoding intrinsic: ${operation}`;
}
