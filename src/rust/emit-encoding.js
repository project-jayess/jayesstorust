import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { base64Decode, base64Encode } from "./emit-base64.js";
import { percentDecoder, percentEncoder } from "./emit-percent-codec.js";

const string = (value) => `std::rc::Rc::<str>::from(${value})`;

export function emitEncoding(operation, input) {
  const fail = emitThrow(`"${operation}: invalid input"`);
  const body = encodingBody(operation.slice("encoding.".length), fail);
  return `{ let input = ${input}; ${body} }`;
}

function encodingBody(operation, fail) {
  switch (operation) {
    case "base64Encode": return string(base64Encode("input.borrow()"));
    case "base64Decode": return emitBytesValue(base64Decode("input", fail));
    case "uriEncode": return `let encode = ${percentEncoder()};
      let mut text = String::new();
      encode(&input, &mut text);
      ${string("text")}`;
    case "uriDecode": return `(${percentDecoder("encoding.uriDecode")})(&input)`;
    case "hexEncode": return `let mut text = String::new();
      let digits = b"0123456789abcdef";
      for &byte in input.borrow().iter() {
        text.push(digits[(byte >> 4) as usize] as char);
        text.push(digits[(byte & 15) as usize] as char);
      }
      ${string("text")}`;
    case "hexDecode": return `if input.len() % 2 != 0 { ${fail} }
      let digit = |byte: u8| (byte as char).to_digit(16).unwrap_or_else(|| { ${fail} }) as u8;
      ${emitBytesValue("input.as_bytes().chunks_exact(2).map(|pair| (digit(pair[0]) << 4) | digit(pair[1])).collect::<Vec<_>>()")}`;
    case "asciiEncode": return `if !input.is_ascii() { ${fail} }
      ${emitBytesValue("input.as_bytes().to_vec()")}`;
    case "asciiDecode": return `let bytes = input.borrow();
      if !bytes.is_ascii() { ${fail} }
      ${string("std::str::from_utf8(&bytes).unwrap()")}`;
    case "utf16Encode": return emitBytesValue("input.encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<_>>()");
    case "utf16Decode": return `let bytes = input.borrow();
      if bytes.len() % 2 != 0 { ${fail} }
      let text = char::decode_utf16(bytes.chunks_exact(2).map(|pair| u16::from_le_bytes([pair[0], pair[1]])))
        .collect::<Result<String, _>>().unwrap_or_else(|_| { ${fail} });
      ${string("text")}`;
    default: throw new TypeError(`Unsupported encoding intrinsic: ${operation}`);
  }
}
