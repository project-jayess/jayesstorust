# Off-screen canvas drawing

`jayess:canvas` draws into a Skia raster surface. The same surface can be inspected with [image helpers](skia-image-pixels.md) or presented through [a native window](window.md).

- `drawLine(canvas, x1, y1, x2, y2, color, options?)` strokes a line between two points.
- `drawRect(canvas, x, y, width, height, color, options?)` and `drawEllipse(canvas, x, y, width, height, color, options?)` stroke outlines centered on the shape boundary. Pass `{ strokeWidth: 2 }` to set a positive integer width. The default width is one pixel.
- `drawPixel(canvas, x, y, color)` paints one pixel. Drawing uses source-over compositing, including `drawImage(target, source, x, y)` and `drawCanvas(target, source, x, y)`.
- `getPixel(canvas, x, y)` reads a color or returns null outside the surface. `copy(canvas)` creates an independent pixel snapshot. `savePpm(canvas, path)` writes an off-screen image.

Use `transpileFile` to emit a Rust project and Cargo manifest without building it. Use `compileFile` to build the executable.

See [canvas transforms and clipping](canvas-state.md) for scoped drawing state.

See [canvas paths](canvas-paths.md) for polylines, polygons, and triangles backed by Skia.

See [canvas curves and capsules](canvas-curves.md) for quadratic and cubic Bézier strokes and rounded capsules.

Run `node custom-test/canvas-strokes/run.js` to check stroke coverage, untouched interiors, and compositing onto a second canvas. It prints `42` and copies the executable into `custom-test/canvas-strokes/dist`.
