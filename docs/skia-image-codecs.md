# Skia image codecs

`jayess:image` uses Skia to decode static images into editable raster surfaces. `decodeImage(bytes)` detects the format from the data. `loadImage(path)` also detects formats from the data and selects the [TGA reader](skia-image-bitmap-files.md) for paths ending in `.tga`.

Format-specific helpers are available for PNG, JPEG, GIF, WebP, and BMP. Use `decodePng` or `loadPng`, for example, to require PNG input. GIF and WebP decoding returns a still image. `loadJpg` is an alias for `loadJpeg`.

`encodePng(image)` returns PNG bytes, and `savePng(image, path)` writes a PNG file. PNG round trips preserve transparency. `metadataFromFile(path)` returns the encoded `width`, `height`, and lowercase `format` from the image header without decoding its pixels.

Malformed data, format mismatches, and images above 16,777,216 decoded pixels raise catchable errors. Visit [Skia raster pixels](skia-image-pixels.md) for pixel access.

The generic loaders also recognize [ASCII PPM and PGM](skia-image-netpbm.md).

Use `packImage(path)` to embed a static image in the executable. [Packed XML and images](skia-packed-assets.md)

See [static WebP](skia-image-webp.md) for lossless byte and file encoding.

Run `node custom-test/skia-image-codec/run.js` to compare compiler modes and build the native probe. It prints `42` from a writable working directory.
