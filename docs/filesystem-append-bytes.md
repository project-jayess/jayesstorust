# Appending binary files

`appendBytesSync(path, bytes)` from `jayess:fs` writes a byte handle to
the end of a file. It creates the file if it is missing, keeps existing
contents, and returns `null`. The data is written as bytes, so zero bytes
and invalid UTF-8 are preserved. The parent directory must already exist.

Both task-based forms accept the same arguments and return a task whose
result is `null`.

| Import | When the append runs | Which bytes are written |
| --- | --- | --- |
| `appendBytes` from `jayess:fs` | When the task is awaited or passed to `waitSync` | The handle's contents when the append runs |
| `appendBytes` from `jayess:fs/background` | On a native worker started at the call site | A copy taken before the worker starts |

I/O errors throw catchable strings. For the task-based calls, the error
is raised when the task is consumed. Wait for one append before starting
another append when file order matters.

Run `node custom-test/filesystem-append-bytes/run.js` from the repository
root. The probe compares transpile-only and native-build output, then
runs the executable in a fresh directory under `temp/`. It verifies the
bytes `FF 00 2A` and prints `42`.
