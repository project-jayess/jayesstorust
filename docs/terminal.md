# Terminal helpers

Import these functions from `jayess:terminal`. Use `jayess:console` to write the resulting ANSI strings.

- `ansi(style)` returns an SGR escape sequence. Styles include `reset`, `bold`, `dim`, `italic`, `underline`, the eight standard foreground colors from `black` to `white`, and matching background styles such as `bgRed`. Unknown styles raise a catchable Jayess exception.
- `stripAnsi(text)` removes complete CSI sequences introduced by ESC followed by `[`. Plain Unicode text and incomplete sequences are preserved.
- `cursorTo(row, column)` returns an absolute cursor-position sequence. Coordinates must be one-based whole numbers in the unsigned 32-bit range.
- `clearScreen()` and `clearLine()` return sequences that clear the entire screen or current line, respectively.
- `size()` reads `COLUMNS` and `LINES` from the environment. It returns `{ columns, rows }` when both are positive unsigned 32-bit integers and `null` otherwise.

Run `node custom-test/terminal/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/terminal/dist/`.
