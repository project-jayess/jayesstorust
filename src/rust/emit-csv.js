import { iterationPlan } from "../semantic/check-iteration.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { emitCsvParse } from "./emit-csv-parse.js";

export function emitCsv(operation, input, type) {
  if (operation === "csv.parse") return emitCsvParse(input);
  const rows = iterationPlan("of", type);
  if (rows.iteration.types?.length === 0) return `{ let _ = ${input}; std::rc::Rc::<str>::from("") }`;
  const row = iterationPlan("of", rows.element);
  const cells = row.iteration.types?.length === 0
    ? "std::iter::empty::<std::rc::Rc<str>>()"
    : emitValueIterator("row", row.iteration, row.element);
  const value = row.element?.kind === "nullable" ? 'cell.as_deref().unwrap_or("")' : "cell.as_ref()";
  return `{
    let rows = ${input};
    let mut text = String::new();
    for (index, row) in (${emitValueIterator("rows", rows.iteration, rows.element)}).enumerate() {
      if index > 0 { text.push('\\n'); }
      let mut cells = (${cells}).peekable();
      if cells.peek().is_none() { text.push_str("\\\"\\\""); }
      for (column, cell) in cells.enumerate() {
        if column > 0 { text.push(','); }
        let cell: &str = ${value};
        if cell.is_empty() || cell.contains([',', '"', '\\r', '\\n']) {
          text.push('"');
          for ch in cell.chars() {
            if ch == '"' { text.push('"'); }
            text.push(ch);
          }
          text.push('"');
        } else {
          text.push_str(cell);
        }
      }
    }
    std::rc::Rc::<str>::from(text)
  }`;
}
