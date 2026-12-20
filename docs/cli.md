# Command-line arguments

`jayess:cli` parses native command-line arguments using Rust’s standard library. It works in transpile-only mode without a Cargo dependency.

```js
import { flag, option, parseArgv, positional } from "jayess:cli";
import { print } from "jayess:console";

function main() {
  const args = parseArgv();
  if (flag(args, "verbose")) { print(positional(args, 0, "input.txt")); }
  print(option(args, "format", "text"));
  return 0;
}
```

`parseArgv()` skips the native executable name. `parse(args)` reads all entries from an explicit string array. Both return a record with flag names, an option dictionary, and ordered positional arguments.

- `--name=value` and `--name value` set an option. The last value for a repeated option wins. Use `--name=-1` when a value starts with a dash.
- A bare long name without a following value and a single-character short name such as `-v` set flags. A standalone `--` ends option parsing.
- `flag(args, name)` checks for a flag. `option(args, name, fallback)` and `positional(args, index, fallback)` return strings. Positional indices start at zero.

Run `node custom-test/cli/run.js` to build the probe. The executable is saved under `custom-test/cli/dist/` and prints `42` on success.

Run `node custom-test/cli/run-standalone.js` for the standalone build.
Pass `--probe 42` to verify process argument parsing.
