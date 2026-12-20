# Time and timers

`jayess:time` provides a monotonic clock shared by modules in the generated program. Use `millis()` to take a timestamp and `elapsed(start)` to measure the milliseconds since that timestamp.

- `seconds(value)` and `minutes(value)` convert numeric counts to milliseconds. Fractional counts are supported.
- `formatDuration(milliseconds)` rounds to the nearest millisecond and combines the nonzero minute, second, and millisecond fields. For example, `formatDuration(-61002)` returns `"-1m1s2ms"`.
- Numeric arguments must be finite. Invalid values and overflowing conversions raise catchable Jayess exceptions.

`sleep(milliseconds)` from `jayess:timers` returns a task that resolves with `null`. Its delay starts at the call site. Consuming the task with `await` or `waitSync` blocks the consuming thread for the remaining delay. The duration must be finite, nonnegative, and representable by the native timer. Callback timeouts and intervals are tracked separately in the checklist.

Run `node custom-test/time/run.js` to generate Rust, compile the probe, and verify that it prints `42`. The executable is saved in `custom-test/time/dist/`.

Run `node custom-test/time/run-standalone.js` to verify the shared clock,
duration helpers, and `sleep` through the standalone compiler.
