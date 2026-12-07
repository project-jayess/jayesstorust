# Skia image transforms

`jayess:image` provides transforms for [software raster images](skia-image-pixels.md). Each transform returns a new image. Source pixels remain independent of later edits to the result.

- `crop(image, x, y, width, height)` and `subimage` copy a rectangle inside the source. Coordinates and dimensions must be whole pixels, and the rectangle must fit inside the image.
- `resizeNearest(image, width, height)` scales with nearest-neighbor sampling.
- `flipHorizontal(image)` and `flipVertical(image)` mirror the source. `rotate90(image)` rotates clockwise and swaps width and height.

`blit(target, source, x, y)` replaces destination pixels, including alpha. `transparentBlit` blends source pixels over the destination. Both clip to the target and return the target handle. `copyRect(image, sourceX, sourceY, width, height, targetX, targetY)` copies within the same image, clips both ends, and takes a snapshot so overlapping regions work.

Run `node custom-test/skia-image-transform/run.js` to compare compiler modes and build the native probe. It prints `42` after checking pixel placement, overlap, transparency, and bounds.
