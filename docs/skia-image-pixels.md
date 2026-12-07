# Skia raster pixels

`jayess:image` provides software raster images on the same Skia backend as [`jayess:canvas`](skia-canvas.md). This image API runs without a native window.

- `metadata(image)` returns the pixel width and height.
- `getPixel(image, x, y)` reads an RGBA color at integer coordinates and returns null outside the image. Alpha is normalized to 0 through 1. Skia's premultiplied storage can round translucent colors during conversion.
- `setPixel(image, x, y, color)` replaces one pixel and returns the original image handle. Invalid coordinates raise a catchable exception.
- `copy(image)` returns an independent raster copy. `fillRect` replaces pixels in the rectangle, while `fillRectAlpha` blends the supplied color over them.

Run `node custom-test/skia-image-pixels/run.js` to compare compiler modes and build the native probe. It prints `42`.

See [Skia image transforms](skia-image-transforms.md) for cropping, resizing, flipping, rotation, and copies between regions.

See [Skia image codecs](skia-image-codecs.md) for byte and file decoding, PNG encoding, and header metadata.
