# Operating-system metadata

Import these functions from `jayess:os`. They use Rust's standard library and are available in both compiler modes.

| Function | Result |
| --- | --- |
| `platform()` | `linux`, `darwin`, `windows`, `freebsd`, `unix` for other Unix targets, or `unknown` |
| `arch()` | `x64`, `x86`, `arm64`, `arm`, or `unknown` |
| `homeDir()` | The first nonempty value from `USERPROFILE` and `HOME` on Windows, or `HOME` elsewhere. Returns `null` when unavailable. |
| `tmpDir()` | The temporary directory reported by Rust for the running process |
| `hostname()` | The first nonempty value from `COMPUTERNAME` and `HOSTNAME` on Windows, or `HOSTNAME` and `COMPUTERNAME` elsewhere. Returns `null` when unavailable. |
| `newline()` | `\r\n` on Windows and `\n` elsewhere |

Platform and architecture describe the compiled target. Directory and hostname values are read at runtime. An environment value or directory path that cannot be represented as UTF-8 raises a catchable Jayess exception.

Run `node custom-test/os/run.js` to transpile, compile, and run a probe that prints the platform, architecture, and `42`. The executable is saved in `custom-test/os/dist/`.
Use `node custom-test/os/run-standalone.js` to run the standalone version.
