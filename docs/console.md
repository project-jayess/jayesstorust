# Terminal input and output

Import the Jayess console explicitly:

```js
import * as console from "jayess:console";

function main() {
  console.write("Jayess result: ");
  console.print(6 * 7);
  return 0;
}
```

| Export | Behavior |
| --- | --- |
| `print(value)`, `log(value)` | Write a scalar to stdout and append a newline |
| `error(value)` | Write a scalar to stderr and append a newline |
| `write(text)`, `writeLine(text)` | Write a string to stdout. `writeLine` appends a newline. |
| `readLine()` | Read one UTF-8 line, trim its trailing LF or CRLF, and return `null` at EOF |
| `prompt(text)` | Write and flush a string prompt, then read a line |
| `readStdin()` | Read the remaining UTF-8 stdin through EOF |

The scalar output functions accept numbers, booleans, strings, and `null`, including nullable values of those types. Output calls return Jayess `null`. Use `console.readLine() ?? ""` when a caller needs a string at EOF.

The built-in module resolves in both the string and file APIs. Running `node custom-test/console/run.js` builds a standalone executable that prints `Jayess result: 42` and exits with code 42.
