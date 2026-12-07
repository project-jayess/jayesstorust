import { emitThrow } from "./emit-exceptions.js";

export function emitColorParse(input) {
  const fail = emitThrow('"color.parse: invalid color text"');
  return `{
    let input = ${input}.trim();
    if let Some(hex) = input.strip_prefix('#') {
      let digit = |byte: u8| (byte as char).to_digit(16).unwrap_or_else(|| { ${fail} });
      let short = |byte| f64::from(digit(byte) * 17);
      let pair = |high, low| f64::from(digit(high) * 16 + digit(low));
      match *hex.as_bytes() {
        [r, g, b] => (short(r), short(g), short(b), 1.0),
        [r1, r2, g1, g2, b1, b2] => (pair(r1, r2), pair(g1, g2), pair(b1, b2), 1.0),
        _ => { ${fail} },
      }
    } else {
      let Some((name, fields)) = input.split_once('(') else { ${fail} };
      let Some(fields) = fields.strip_suffix(')') else { ${fail} };
      let mut fields = fields.split(',');
      let mut channel = || fields.next().and_then(|field| field.trim().parse::<f64>().ok())
        .unwrap_or_else(|| { ${fail} });
      let red = channel(); let green = channel(); let blue = channel();
      let alpha = match name {
        "rgb" => 1.0, "rgba" => channel(), _ => { ${fail} },
      };
      if fields.next().is_some() { ${fail} }
      (red, green, blue, alpha)
    }
  }`;
}
