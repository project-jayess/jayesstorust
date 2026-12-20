# Jayess-native tests

Import `test` and `run` from `jayess:test`. Use `test(name, callback)` to create a case with a string name and a zero-argument callback. The module provides `assertEqual`, `assertNotEqual`, `assertOk`, and `assertThrows` using the same implementations as `jayess:assert`.

```js
import { assertEqual, run, test } from "jayess:test";
import { waitSync } from "jayess:async";

function main() {
  const summary = waitSync(run([
    test("addition", () => { assertEqual(20 + 22, 42); })
  ]));
  return summary.failed;
}
```

`run(cases)` returns a task. Consume it with `await` or `waitSync` to execute cases in input order on the consuming thread. A case that returns a task is awaited before the next case starts. String exceptions become failure results and the runner continues. Other exceptions propagate.

The summary contains `total`, `passed`, `failed`, and a read-only `results` sequence. Each result has `name`, `passed`, `failed`, `error` and `durationMillis`. Successful cases have a null error. The duration field currently reports zero.

Run `node custom-test/test-runner/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/test-runner/dist/`.

Run `node custom-test/test-runner/run-standalone.js` to build the same probe
through the standalone compiler.
