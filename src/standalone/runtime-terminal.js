import { join } from "jayess:array";
import { terminalRuntime } from "../rust/terminal-runtime.js";

export function runtimeTerminal() {
  return join([terminalRuntime, `
pub fn terminal_ansi(args: Vec<V>) -> V { V::text(terminal_style(text(&args[0])).unwrap_or_else(|message| fault(message))) }
pub fn terminal_stripAnsi(args: Vec<V>) -> V { V::text(terminal_strip(text(&args[0]))) }
pub fn terminal_clearScreen(_: Vec<V>) -> V { V::text(TERMINAL_CLEAR_SCREEN) }
pub fn terminal_clearLine(_: Vec<V>) -> V { V::text(TERMINAL_CLEAR_LINE) }
pub fn terminal_cursorTo(args: Vec<V>) -> V {
    V::text(terminal_cursor(number(&args[0]), number(&args[1])).unwrap_or_else(|message| fault(message)))
}
pub fn terminal_size(_: Vec<V>) -> V {
    terminal_dimensions().map_or(V::Null, |(columns, rows)|
        V::record(vec![("columns", V::Number(columns.into())), ("rows", V::Number(rows.into()))]))
}
`], "");
}
