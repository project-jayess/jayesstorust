import { csvParser } from "./csv-runtime.js";
import { emitThrow } from "./emit-exceptions.js";

export function emitCsvParse(input) {
  return `{
    ${csvParser}
    let input = ${input};
    let rows = parse_csv(&input, std::rc::Rc::<str>::from, std::rc::Rc::new)
      .unwrap_or_else(|error| { ${emitThrow("error")} });
    std::rc::Rc::new(rows)
  }`;
}
