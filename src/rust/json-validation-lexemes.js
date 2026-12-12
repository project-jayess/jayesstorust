export function jsonValidationLexemes() {
  return `
  fn hex_unit(&mut self) -> JsonCheck<u16> {
    let mut unit = 0;
    for _ in 0..4 {
      let Some(digit) = self.peek().and_then(|byte| (byte as char).to_digit(16)) else {
        return self.error("expected a hexadecimal digit");
      };
      unit = unit * 16 + digit as u16;
      self.at += 1;
    }
    Ok(unit)
  }

  fn string(&mut self) -> JsonCheck<String> {
    self.expect(b'"', "expected a string")?;
    let mut output = Vec::new();
    while let Some(byte) = self.peek() {
      self.at += 1;
      match byte {
        b'"' => return Ok(String::from_utf8(output).expect("decoded JSON text is UTF-8")),
        b'\\\\' => {
          if self.take(b'u') {
            let scalar = match self.hex_unit()? {
              high @ 0xd800..=0xdbff => {
                if !self.take(b'\\\\') || !self.take(b'u') {
                  return self.error("expected a low surrogate");
                }
                let low = self.hex_unit()?;
                if !(0xdc00..=0xdfff).contains(&low) { return self.error("expected a low surrogate"); }
                0x10000 + ((u32::from(high) - 0xd800) << 10) + (u32::from(low) - 0xdc00)
              }
              0xdc00..=0xdfff => return self.error("unexpected low surrogate"),
              unit => u32::from(unit),
            };
            if self.build {
              let mut bytes = [0; 4];
              output.extend_from_slice(char::from_u32(scalar).unwrap().encode_utf8(&mut bytes).as_bytes());
            }
          } else {
            let decoded = match self.peek() {
              Some(byte @ (b'"' | b'\\\\' | b'/')) => byte,
              Some(b'b') => 8, Some(b'f') => 12, Some(b'n') => 10, Some(b'r') => 13, Some(b't') => 9,
              _ => return self.error("invalid string escape"),
            };
            self.at += 1;
            if self.build { output.push(decoded); }
          }
        }
        0..=31 => { self.at -= 1; return self.error("unescaped control character"); }
        byte => { if self.build { output.push(byte); } }
      }
    }
    self.error("unterminated string")
  }

  fn digits(&mut self) -> JsonCheck {
    let start = self.at;
    while matches!(self.peek(), Some(b'0'..=b'9')) { self.at += 1; }
    if self.at == start { self.error("expected a digit") } else { Ok(()) }
  }

  fn number(&mut self) -> JsonCheck<f64> {
    let start = self.at;
    self.take(b'-');
    if !self.take(b'0') { self.digits()?; }
    if self.take(b'.') { self.digits()?; }
    if self.take(b'e') || self.take(b'E') {
      if !self.take(b'+') { self.take(b'-'); }
      self.digits()?;
    }
    match self.text[start..self.at].parse::<f64>() {
      Ok(number) if number.is_finite() => Ok(number),
      _ => self.error("number is outside the finite range"),
    }
  }
`;
}
