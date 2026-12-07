import { emitAggregate } from "./emit-object.js";
import { jsonValidationLexemes } from "./json-validation-lexemes.js";

export const jsonValidationRuntime = `
type JsonCheck<T = ()> = Result<T, (&'static str, usize)>;
type JsonValue = std::rc::Rc<JayessJson>;

#[derive(PartialEq)]
enum JayessJson {
    Null,
    Boolean(bool),
    Number(f64),
    Text(std::rc::Rc<str>),
    Array(Vec<JsonValue>),
    Object(std::collections::BTreeMap<String, JsonValue>),
}

struct JayessJsonValidator<'a> {
    text: &'a str,
    at: usize,
    build: bool,
}

impl JayessJsonValidator<'_> {
  fn peek(&self) -> Option<u8> { self.text.as_bytes().get(self.at).copied() }

  fn take(&mut self, byte: u8) -> bool {
    if self.peek() != Some(byte) { return false; }
    self.at += 1;
    true
  }

  fn error<T>(&self, message: &'static str) -> JsonCheck<T> { Err((message, self.at)) }

  fn expect(&mut self, byte: u8, message: &'static str) -> JsonCheck {
    if self.take(byte) { Ok(()) } else { self.error(message) }
  }

  fn whitespace(&mut self) {
    while matches!(self.peek(), Some(b' ' | b'\\t' | b'\\r' | b'\\n')) { self.at += 1; }
  }

  fn literal(&mut self, literal: &[u8]) -> JsonCheck {
    for &byte in literal { self.expect(byte, "invalid literal")?; }
    Ok(())
  }

  fn collection(&mut self, object: bool, depth: usize) -> JsonCheck<JayessJson> {
    if depth >= 128 { return self.error("JSON nesting limit exceeded"); }
    self.at += 1;
    let end = if object { b'}' } else { b']' };
    self.whitespace();
    let mut fields = std::collections::BTreeMap::new();
    let mut elements = Vec::new();
    if !self.take(end) { loop {
      self.whitespace();
      let key = if object {
        let key = self.string()?;
        self.whitespace();
        self.expect(b':', "expected ':' after object key")?;
        Some(key)
      } else { None };
      let value = self.value(depth + 1)?;
      if self.build {
        let value = std::rc::Rc::new(value);
        if let Some(key) = key { fields.insert(key, value); } else { elements.push(value); }
      }
      self.whitespace();
      if self.take(end) { break; }
      self.expect(b',', "expected a comma or closing delimiter")?;
    } }
    Ok(if object { JayessJson::Object(fields) } else { JayessJson::Array(elements) })
  }

  fn value(&mut self, depth: usize) -> JsonCheck<JayessJson> {
    self.whitespace();
    match self.peek() {
      Some(b'[') => self.collection(false, depth),
      Some(b'{') => self.collection(true, depth),
      Some(b'"') => self.string().map(|text| if self.build {
        JayessJson::Text(std::rc::Rc::from(text))
      } else { JayessJson::Null }),
      Some(b'n') => self.literal(b"null").map(|()| JayessJson::Null),
      Some(b't') => self.literal(b"true").map(|()| JayessJson::Boolean(true)),
      Some(b'f') => self.literal(b"false").map(|()| JayessJson::Boolean(false)),
      Some(b'-' | b'0'..=b'9') => self.number().map(JayessJson::Number),
      _ => self.error("expected a JSON value"),
    }
  }

  ${jsonValidationLexemes}
}

fn _jayess_read_json(text: &str, build: bool) -> JsonCheck<JayessJson> {
  let mut parser = JayessJsonValidator { text, at: 0, build };
  let value = parser.value(0)?;
  parser.whitespace();
  if parser.at == text.len() { Ok(value) } else { parser.error("unexpected trailing input") }
}
`;

export function emitJsonValidation(operation, value) {
  if (operation === "json.isJsonText") return `crate::_jayess_read_json(&${value}, false).is_ok()`;
  return `{
    let text = ${value};
    crate::_jayess_read_json(&text, false).err().map(|(message, offset)| {
      let mut line = 1;
      let mut column = 1;
      for (position, ch) in text.char_indices() {
        if position >= offset { break; }
        if ch == '\\n' { line += 1; column = 1; } else { column += 1; }
      }
      ${emitAggregate(["std::rc::Rc::<str>::from(message)", "line as f64", "column as f64"])}
    })
  }`;
}
