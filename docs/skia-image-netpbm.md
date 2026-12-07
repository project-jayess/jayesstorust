# ASCII PPM and PGM

`jayess:image` reads and writes ASCII RGB PPM (`P3`) and grayscale PGM (`P2`). Both use an eight-bit maximum sample of 255. Readers accept whitespace and `#` comments and require the exact number of pixel samples. Decoded pixels are opaque RGBA, with grayscale copied into all three color channels.

Use `encodePpm` or `encodePgm` for bytes, and `savePpm` or `savePgm` for files. Encoders emit deterministic text, omit alpha, and compute grayscale using weighted RGB luminance. Use the matching `decode` and `load` helpers to require one format. `decodeImage`, `loadImage`, and `metadataFromFile` also recognize these formats.

Run `node custom-test/skia-image-netpbm/run.js` to compare compiler modes and build the native probe. The executable prints `42` in a writable working directory.
