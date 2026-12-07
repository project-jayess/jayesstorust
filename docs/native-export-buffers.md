# Strings and bytes in shared libraries

Use `"string"`, `"bytes"`, `"string?"`, or `"bytes?"` in `exportParameters`. Jayess can also infer one of these types as a return. Fixed arrays and records can contain buffer fields. The generated C header declares their layouts.

Input buffers use `struct JayessBufferView`, with a read-only byte pointer and a byte count. Keep the pointed-to bytes readable for the duration of the call. Jayess copies them into its own storage. A null pointer or zero length is treated as empty. Strings use UTF-8, preserve embedded NUL bytes, and replace malformed input with the Unicode replacement character. Byte buffers preserve every byte.

Returned buffers use `struct JayessOwnedBuffer`, which contains an independent allocation and its byte count. The host releases each returned buffer once by passing it unchanged to the same library's `jayess_free_buffer` export. The length is measured in bytes, and the data has no trailing NUL terminator. Empty returned buffers have a null pointer and zero length. Optional buffers also carry a `present` flag, so an absent value and a present empty value remain distinct.

Run `node custom-test/shared-library-buffers/run.js` to build a native Rust host, a Jayess shared library, and its C header. The host prints `42` after checking ownership, UTF-8, binary data, and optional values. The runnable host and its library are copied into `custom-test/shared-library-buffers/dist`.
