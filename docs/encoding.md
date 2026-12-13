# Text and binary encoding

Import these helpers from `jayess:encoding`. They use Jayess strings and `jayess:bytes` values and work in both compiler modes using the Rust standard library.

| Helpers | Format |
| --- | --- |
| `base64Encode(bytes)`, `base64Decode(text)` | Standard Base64 with padding when needed. Decoding rejects misplaced padding and nonzero unused bits. |
| `hexEncode(bytes)`, `hexDecode(text)` | Two lowercase hexadecimal digits per byte. Decoding accepts either case and requires an even number of digits. |
| `asciiEncode(text)`, `asciiDecode(bytes)` | One byte per ASCII character. Values outside the ASCII range raise an exception. |
| `utf16Encode(text)`, `utf16Decode(bytes)` | Little-endian UTF-16, including surrogate pairs for supplementary characters. Decoding rejects odd byte lengths and unpaired surrogates. A byte-order mark is treated as text. |
| `uriEncode(text)`, `uriDecode(text)` | UTF-8 percent encoding. Encoding leaves ASCII letters, digits, and `-._~` literal. Decoding treats `+` as a literal plus. |

Malformed encoded input raises a catchable Jayess exception.

Run `node custom-test/encoding/run.js` with the Node.js compiler or
`node custom-test/encoding/run-standalone.js` with the standalone compiler.
The probe prints `42` and saves its executable in `custom-test/encoding/dist/`.
