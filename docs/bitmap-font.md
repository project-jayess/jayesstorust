# Custom bitmap fonts

Use `jayess:font` to define a bitmap font, measure multiline text, and draw it onto a Skia raster surface.

```js
import { create, savePng } from "jayess:canvas";
import { rgba } from "jayess:color";
import { createFont, drawText } from "jayess:font";

const font = createFont("demo", { A: ["10", "01"], "?": ["01", "10"] }, {
  charWidth: 2, charHeight: 2, advance: 3, baseline: 1, lineHeight: 3
});
const surface = create(12, 6);
drawText(surface, font, "AA", 0, 0, rgba(255, 255, 255, 1));
savePng(surface, "text.png");
```

Glyph keys are individual Unicode characters. Each row contains one `0` or `1` per pixel. A `1` draws a pixel and a `0` leaves the surface unchanged. Missing characters use the `?` glyph when supplied and otherwise advance without drawing. A newline starts a new line.

`fontMetrics(font)` returns the declared metrics, and `lineHeight(font)` returns the vertical advance. `measureText(font, text)` returns the widest line's advance and the total line height. `drawText` takes the top-left origin and returns the same surface handle. Invalid glyphs or metrics raise a catchable exception.

Pass `null` as the font to use the active default. [Bitmap font registry](font-registry.md)

Use `drawTextAligned` to place and clip text inside a rectangle. [Aligned bitmap text](bitmap-font-alignment.md)

For registered fonts and wrapped text boxes, use the canvas text helpers. [Canvas text](canvas-text.md)

Use `loadFont(name, path)` to load and register glyphs at runtime. [Bitmap font files](bitmap-font-files.md)

Use `measureGlyph(font, character)` to read `{ width, height, advance, missing }`, or `charWidth(font, character)` to read the width alone. A fallback glyph reports its cell size with `missing: true`. If the character has no fallback, its width and height are zero and it keeps the normal horizontal advance. A newline reports zero width and advance, with the font's line height. Both helpers accept `null` for the active default and require exactly one Unicode character.

Run `node custom-test/bitmap-glyph-metrics/run.js` to verify glyph metrics in both compiler modes. The executable prints `42`.

Run `node custom-test/bitmap-font/run.js` to verify both compiler modes. Its executable checks measured dimensions, glyph pixels, and the missing-character fallback before printing `42`.
