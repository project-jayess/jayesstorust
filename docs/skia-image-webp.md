# Static WebP

`jayess:image` reads and writes WebP in the same raster format used by the Skia image module. `encodeWebp(image)` returns lossless WebP bytes, and `saveWebp(image, path)` writes those bytes to a file. The encoder preserves the raster's alpha channel. [Rust WebP encoder](https://docs.rs/image-webp/0.2.5/image_webp/struct.WebPEncoder.html)

`decodeWebp(bytes)` and `loadWebp(path)` require WebP input. The generic `decodeImage`, `loadImage`, and `metadataFromFile` helpers detect WebP by its contents. Static decoding of an animated WebP returns its first frame. [Rust WebP decoder](https://docs.rs/image-webp/0.2.5/image_webp/struct.WebPDecoder.html)

The compiler adds the WebP codec dependency for image I/O that can use it. Canvas drawing and raster transforms do not need that dependency.

Run `node custom-test/skia-image-webp/run.js` to compare compiler modes and build the native probe. It prints `42` after checking deterministic encoding, alpha, file metadata, and malformed input.

See [animated WebP](skia-webp-animation.md) to read and write all frames with their durations.
