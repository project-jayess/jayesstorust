# System helpers

Import `args()`, `cwd()`, `getEnv(name)`, and `hasEnv(name)` from `jayess:system` to inspect the running process. They use the same implementation as their [process counterparts](process.md). `args()` includes the executable name as the first item.

`exitCode(value)` stores and returns a signed 32-bit integer status. Execution continues after the call. On normal completion the executable uses the last stored status, or the return value of `main` if no status was set. A fractional or out-of-range value raises a catchable Jayess exception and leaves the stored status unchanged.

An uncaught Jayess exception exits with status `1`. To terminate immediately with a specific status, use `exit(code)` from `jayess:process`. A shared library has no executable entry point to apply a stored status.

Run `node custom-test/system/run.js` to verify both compiler modes and build the probe. It prints `42` before exiting with status `42`. The executable is saved in `custom-test/system/dist/`.
Use `node custom-test/system/run-standalone.js` to run the standalone version.
