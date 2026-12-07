# Stored DEFLATE and gzip

`jayess:compress` exports `deflate(bytes)`, `inflate(bytes)`, `gzip(bytes)`, and `gunzip(bytes)`. Each accepts and returns a Jayess byte buffer. The generated Rust uses the standard library.

`deflate` writes raw stored DEFLATE blocks, which wrap the input bytes without reducing their size. `gzip` adds a single gzip member header and a trailer with CRC32 and the input size modulo 2³².

`inflate` checks block lengths and rejects trailing bytes. `gunzip` also validates the checksum and size. The supported input is stored blocks and a single gzip member without optional header fields. Unsupported block types, unsupported headers, and malformed input raise catchable exceptions.

Run `node custom-test/compress/run.js` to compare compiler modes and build the native probe. The executable under `custom-test/compress/dist/` prints `42` after checking an external gzip sample, multi-block input, empty input, and malformed data.
