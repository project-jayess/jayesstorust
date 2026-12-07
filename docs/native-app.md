# Native app probe

The [native app probe](../custom-test/native-app/src/main.js) sends one byte
over loopback TCP. An async request handler writes the byte to a scratch
file on a filesystem worker, starts a child process, and awaits its result.
The child reads the file and doubles the byte. The handler forwards the
child's output to the client, which checks that it received `42`. The app
closes the sockets and removes the request file when the exchange ends.

From the repository root, run:

```powershell
node custom-test/native-app/run.js
```

The runner compares the Rust sources and Cargo manifests from transpile-only
and compile modes, then runs the executable. Success prints `42` and exits
with status `42`. Generated projects and scratch files use `temp/`.

Run the saved executable again with `--scratch` followed by the path to an
existing writable directory. On Windows, from the repository root:

```powershell
.\custom-test\native-app\dist\jayess_program.exe --scratch .\temp
```

On macOS and Linux, use `./custom-test/native-app/dist/jayess_program`.
