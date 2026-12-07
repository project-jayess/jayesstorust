# Animated WebP

`jayess:image` provides `encodeAnimatedWebp(frames, options?)` and `saveAnimatedWebp(frames, path, options?)`. Each frame is an object with an `image` and a positive whole-number `duration` in milliseconds. Frames must share dimensions. Set `loopCount` to a whole number from 0 through 65,535. The default is zero, which loops indefinitely. The encoder writes lossless full-canvas frames and preserves alpha. [WebP container specification](https://developers.google.com/speed/webp/docs/riff_container)

`decodeAnimatedWebp(bytes)` and `loadAnimatedWebp(path)` return `{ width, height, loopCount, frames }`. Each returned frame contains an independent raster and its duration in file order. The decoder composites partial frames into full rasters and rejects still images or animations above the total decoded pixel limit.

Use the [static WebP helpers](skia-image-webp.md) to read or write a single image. Run `node custom-test/skia-webp-animation/run.js` to compare compiler modes and build the native probe. It prints `42` after checking timing, transparent frames, loop counts, and file I/O.
