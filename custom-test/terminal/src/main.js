import * as terminal from "jayess:terminal";
import { getEnv } from "jayess:process";
import { print } from "jayess:console";

function main() {
  if (terminal.ansi("bgRed") !== "\x1b[41m") { return 1; }
  if (terminal.cursorTo(2, 3) !== "\x1b[2;3H") { return 2; }
  if (terminal.clearScreen() !== "\x1b[2J" || terminal.clearLine() !== "\x1b[2K") { return 3; }
  const rendered = "\x1b[1mé\x1b[?25l\x1b[0m🐈";
  if (terminal.stripAnsi(rendered) !== "é🐈") { return 4; }
  const incomplete = "\x1b[12";
  if (terminal.stripAnsi(incomplete) !== incomplete) { return 5; }
  try { terminal.ansi("unknown"); return 6; } catch (message) {}
  try { terminal.cursorTo(0, 1); return 7; } catch (message) {}
  const dimensions = terminal.size();
  const mode = getEnv("JAYESS_TERMINAL_PROBE");
  if (mode === "configured") {
    if (dimensions === null || dimensions.columns !== 80 || dimensions.rows !== 24) { return 8; }
  }
  if (mode === "invalid" && dimensions !== null) { return 9; }
  print(42);
  return 42;
}
