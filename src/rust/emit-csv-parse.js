import { emitThrow } from "./emit-exceptions.js";

export function emitCsvParse(input) {
  const fail = emitThrow('"csv.parse: malformed quoted field"');
  return `{
    #[derive(PartialEq)]
    enum Field { Start, Plain, Quoted, Closed }
    let input = ${input};
    let mut chars = input.chars().peekable();
    let mut state = Field::Start;
    let mut rows = Vec::new();
    let mut row = Vec::new();
    let mut cell = String::new();
    while let Some(ch) = chars.next() {
      if state == Field::Quoted {
        if ch != '"' {
          cell.push(ch);
        } else if chars.next_if_eq(&'"').is_some() {
          cell.push('"');
        } else {
          state = Field::Closed;
        }
        continue;
      }
      match ch {
        '\\r' => {},
        ',' | '\\n' => {
          row.push(std::rc::Rc::<str>::from(std::mem::take(&mut cell)));
          if ch == '\\n' { rows.push(std::rc::Rc::new(std::mem::take(&mut row))); }
          state = Field::Start;
        }
        '"' if state == Field::Start => state = Field::Quoted,
        '"' => { ${fail} }
        _ if state == Field::Closed => { ${fail} }
        _ => {
          cell.push(ch);
          state = Field::Plain;
        }
      }
    }
    if state == Field::Quoted { ${fail} }
    if state != Field::Start || !row.is_empty() {
      row.push(std::rc::Rc::<str>::from(cell));
      rows.push(std::rc::Rc::new(row));
    }
    std::rc::Rc::new(rows)
  }`;
}
