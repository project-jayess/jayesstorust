# Process metadata and exit

`jayess:process` reads arguments, the working directory, and environment variables from the running native executable.

| Function | Behavior |
| --- | --- |
| `argv()` | Returns a sequence with the executable name as supplied by the host, followed by its arguments. |
| `cwd()` | Returns the native process's current working directory. |
| `getEnv(key)` | Returns the environment value or `null` when the key is absent. |
| `hasEnv(key)` | Checks whether a key is present, including keys with empty values. |
| `envKeys()` | Returns a snapshot of the environment keys sorted by native key order. |
| `envEntries()` | Returns a snapshot of `{ key, value }` records in the same order. |
| `exit(code)` | Immediately exits the process with a signed 32-bit integer status. Use 0 through 255 for portable status reporting. |

Invalid keys, invalid exit codes, and values that cannot be returned as UTF-8 throw catchable strings. A successful `exit()` terminates the process immediately, including when called inside `try/finally`.

Run `node custom-test/process-metadata/run.js` to verify argv, environment inspection, working-directory lookup, and exit status. The probe prints `42` and exits with status `42`.
Use `node custom-test/process-metadata/run-standalone.js` to verify the
same probe through the standalone compiler.
