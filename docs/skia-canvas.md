# Skia image and canvas API

`jayess:image` and `jayess:canvas` share a reference-counted Skia raster surface. Drawing updates are visible through aliases, and mutating operations return the original surface. Run `transpileFile()` to emit the required Cargo dependency and Rust support source without building. Run `compileFile()` to also produce the executable.

| Module | Current functions |
| --- | --- |
| `jayess:image` | `create(width, height, background)`, `width(image)`, `height(image)`, `fill(image, color)`, `fillRect(image, x, y, width, height, color)`, `savePng(image, path)` |
| `jayess:canvas` | `create(width, height)`, `width(canvas)`, `height(canvas)`, `clear(canvas, color)`, `fillRect(canvas, x, y, width, height, color)`, `fillEllipse(canvas, x, y, width, height, color)`, `savePng(canvas, path)` |

Pass colors as objects with numeric `red`, `green`, and `blue` byte channels and `alpha` between zero and one. Field order is arbitrary. Canvas starts transparent. Image rectangle fills replace pixels, and canvas drawing composites over the existing surface. `savePng()` writes the given path and reports success as a boolean.

Use `jayess:gpu.createCanvas` to select an accelerated backend for an off-screen surface. [GPU-backed Skia canvases](skia-gpu-canvas.md)

Run `node custom-test/skia-canvas/run.js` to verify the output in `custom-test/skia-canvas/dist/canvas.png`. Run the copied executable from its `dist` directory to regenerate that image. The same raster surface works with the [window API](window.md) and [XML scene API](skia-xml-scene.md).
