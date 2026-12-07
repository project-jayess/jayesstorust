# BMP and TGA files

`jayess:image` writes uncompressed 24-bit files with `saveBmp(image, path)` and `saveTga(image, path)`. Both return whether the file write succeeded. The file stores RGB channels, so loading it yields opaque pixels.

`loadBmp(path)` reads BMP through Skia. `loadTga(path)` reads uncompressed 24-bit true-color TGA without a color map. TGA decoding respects the horizontal and vertical origins in the header. `loadImage(path)` and `metadataFromFile(path)` select the TGA reader for a case-insensitive `.tga` extension. Unsupported TGA variants and truncated input raise catchable errors.

Run `node custom-test/skia-image-bitmap-files/run.js` to build and run the native probe. It prints `42` after checking BMP row padding, TGA pixel orientation, metadata, and truncated data.
