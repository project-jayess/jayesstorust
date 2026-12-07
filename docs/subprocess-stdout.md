# Successful subprocess output

The `jayess:subprocess` output helpers accept the same executable,
argument array, and optional settings as `runSync`.

| Synchronous | Task | Successful stdout |
| --- | --- | --- |
| `runTextSync` | `runText` | UTF-8 string |
| `runBytesSync` | `runBytes` | Raw byte buffer |
| `runJsonSync` | `runJson` | Parsed JSON handle |

Task variants launch the child when called. Use `await` or `waitSync`
to collect the result. Launch errors surface immediately. The helpers
buffer stdout and stderr. If the child exits unsuccessfully or is
terminated, the helper throws its stderr as a string, including an empty
string when there is no message. Invalid UTF-8 in failure diagnostics is
replaced with `�`.

On success, `runBytes` preserves the original stdout bytes, including
invalid UTF-8. Text and JSON variants require valid UTF-8 on stdout, and
the JSON variants use the same parser as `jayess:json.parse`. On a
successful exit, the helper discards stderr without decoding it.

```js
import { asNumber } from "jayess:json";
import { runJsonSync } from "jayess:subprocess";

function readScore(tool) {
  const value = runJsonSync(tool, ["json"], { timeoutMillis: 2000 });
  return asNumber(value) ?? 0;
}
```

Run `node custom-test/subprocess-stdout/run.js` to verify both compiler
modes. The probe runs itself as a child, checks binary output and failure
diagnostics, then prints `42`. Its executable is saved under `dist/`.
