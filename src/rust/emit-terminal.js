import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { stringLiteral } from "./value-types.js";

const colors = ["Black", "Red", "Green", "Yellow", "Blue", "Magenta", "Cyan", "White"];
const styles = [
  ["reset", 0], ["bold", 1], ["dim", 2], ["italic", 3], ["underline", 4],
  ...colors.flatMap((color, index) => [[color.toLowerCase(), 30 + index], [`bg${color}`, 40 + index]]),
];

function stripAnsi(input) {
  return `{
    let input = ${input};
    let mut output = String::new();
    let mut copied = 0;
    for (start, prefix) in input.match_indices("\\x1b[") {
      let body = start + prefix.len();
      let params = input[body..].bytes().take_while(|byte| (0x30..=0x3f).contains(byte)).count();
      let intermediate = input[body + params..].bytes().take_while(|byte| (0x20..=0x2f).contains(byte)).count();
      let end = body + params + intermediate;
      if matches!(input.as_bytes().get(end), Some(0x40..=0x7e)) {
        output.push_str(&input[copied..start]);
        copied = end + 1;
      }
    }
    output.push_str(&input[copied..]);
    std::rc::Rc::<str>::from(output)
  }`;
}

export function emitTerminal(operation, [first, second]) {
  switch (operation) {
    case "terminal.ansi": {
      const arms = styles.map(([name, code]) => `"${name}" => ${stringLiteral(`\u001b[${code}m`)},`).join(" ");
      return `{ let style = ${first}; match &*style {
        ${arms}
        _ => { ${emitThrow('"terminal.ansi: unknown style"')} }
      } }`;
    }
    case "terminal.stripAnsi": return stripAnsi(first);
    case "terminal.clearScreen": return stringLiteral("\u001b[2J");
    case "terminal.clearLine": return stringLiteral("\u001b[2K");
    case "terminal.cursorTo":
      return `{ let row: f64 = ${first}; let column: f64 = ${second};
        if ![row, column].into_iter().all(|value| value.fract() == 0.0 && (1.0..=u32::MAX as f64).contains(&value)) {
          ${emitThrow('"terminal.cursorTo: expected positive whole coordinates"')}
        }
        std::rc::Rc::<str>::from(format!("\\x1b[{row};{column}H"))
      }`;
    case "terminal.size":
      return `{
        let dimension = |key| std::env::var(key).ok()
          .and_then(|value| value.parse::<u32>().ok()).filter(|value| *value > 0);
        dimension("COLUMNS").zip(dimension("LINES"))
          .map(|(columns, rows)| ${emitAggregate(["f64::from(columns)", "f64::from(rows)"])})
      }`;
    default: throw new TypeError(`Unsupported terminal intrinsic: ${operation}`);
  }
}
