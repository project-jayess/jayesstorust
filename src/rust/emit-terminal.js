import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { terminalRuntime } from "./terminal-runtime.js";

export function emitTerminal(operation, [first, second]) {
  const fail = emitThrow("message");
  const output = {
    "terminal.ansi": `terminal_style(&(${first})).unwrap_or_else(|message| { ${fail} })`,
    "terminal.stripAnsi": `terminal_strip(&(${first}))`,
    "terminal.cursorTo": `terminal_cursor(${first}, ${second}).unwrap_or_else(|message| { ${fail} })`,
    "terminal.clearScreen": "TERMINAL_CLEAR_SCREEN",
    "terminal.clearLine": "TERMINAL_CLEAR_LINE",
  }[operation];
  if (operation === "terminal.size") {
    return `{ ${terminalRuntime} terminal_dimensions().map(|(columns, rows)|
      ${emitAggregate(["f64::from(columns)", "f64::from(rows)"])}) }`;
  }
  return `{ ${terminalRuntime} std::rc::Rc::<str>::from(${output}) }`;
}
