# Native values in standalone programs

Compiled regexes, validation schemas, TCP listeners, and TCP sockets
have distinct Jayess value kinds. Assigning a handle to a local binding,
record field, or closure capture keeps its Rust payload alive. Equality
between handles compares identity. Closing a TCP handle releases the
endpoint for every alias.

Schema validation inspects a JSON snapshot and returns the original
Jayess value. The shared validator reports errors in schema-field
and array-index order. [Schema validation](validate.md)

## Build modes

`transpileFile()` emits the same Rust and Cargo manifest that
`compileFile()` uses for a native build. Regex compilation and matching
register the pinned regex crate. XML parsing registers the pinned XML
parser. YAML, XML formatting, schema validation, MIME, cookie headers,
CLI arguments, timing, and basic TCP use the bundled Rust source.

`transpile()` can emit the dependency-free operations directly from a
source string. A call that requires an external crate receives a
diagnostic directing it to a file build. The standalone compiler
includes each optional runtime once, even when several modules import
the same standard library.

Run `node custom-test/regex/run-standalone.js` for regex matching and
replacement. Run `node custom-test/tcp/run-standalone.js` for a loopback
exchange that checks socket identity and alias closure. Both probes
print `42` on success.
