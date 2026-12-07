# Aligned bitmap text

`drawTextAligned(surface, font, text, bounds, color, options?)` draws bitmap text within a rectangle. The bounds use `{ x, y, width, height }` in canvas coordinates. Pass `null` as the font to use the active default.

- `align` sets the placement of each line independently. Choose `left`, `center`, or `right`. The default is `left`.
- `verticalAlign` places the whole block of lines. Choose `top`, `middle`, or `bottom`. The default is `top`.

Text is clipped to the bounds and uses the current canvas transform and clip. The temporary text clip applies only to this call. The function returns the original surface handle. Invalid options or bounds raise a catchable exception.

Run `node custom-test/bitmap-font-alignment/run.js` to verify both compiler modes and check pixel placement and clipping. The compiled probe prints `42`.
