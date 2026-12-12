import { emitAggregate } from "./emit-object.js";
import { jsonValidationLexemes } from "./json-validation-lexemes.js";
import { jsonValidator, jsonReader } from "./json-validation-runtime.js";

export const jsonValidationRuntime = [jsonValidator(), jsonValidationLexemes(), jsonReader()].join("");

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
