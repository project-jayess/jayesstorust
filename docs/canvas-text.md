# Canvas text

`jayess:canvas` uses the [font registry](font-registry.md) for measuring and drawing text:

- `measureText(surface, text, options?)` returns `{ width, height }`.
- `text(surface, text, x, y, options?)` draws from the top-left origin and returns the surface.
- `drawTextBox(surface, text, bounds, options?)` wraps at character boundaries and clips to `{ x, y, width, height }`. Existing newlines are preserved.
- `measureTextBox(surface, text, bounds, options?)` returns the wrapped content's `{ width, height, lines, lineWidths, lineHeight }` using the same font selection and wrapping rules as `drawTextBox`.

Use `{ font: handle }` to select a font explicitly or `{ fontFamily: "name" }` to look up a registration. An explicit handle takes precedence. An omitted or unknown family uses the active default. Drawing accepts a color from `jayess:color` and defaults to opaque black.

For text boxes, set `horizontal` to `left`, `center`, or `right` and `vertical` to `top`, `middle`, or `bottom`. The defaults are left and top. Text drawing respects the canvas transform and clip.

Text-box measurements report the full content before clipping. Height counts every line, including a trailing empty line after a newline. A single glyph wider than the box stays on its own line and contributes its full advance.

Run `node custom-test/canvas-text/run.js` to compare both compiler modes and verify font selection, wrapping, and drawing. The executable prints `42`.

Run `node custom-test/canvas-text-box-metrics/run.js` to verify wrapped line contents, widths, and rendered pixels. The executable prints `42`.

XML scenes can also use registered fonts for text and shape labels. [Fonts in XML scenes](skia-scene-fonts.md)
