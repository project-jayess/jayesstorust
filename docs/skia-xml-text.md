# Skia XML text boxes

Use a `text` element with a width and height to draw text in a scene. Supply text as child character data or through the `text` attribute. The attribute takes precedence, including when it is empty. Child text is trimmed at the edges.

```xml
<text id="status" x="8" y="8" w="160" h="42"
  padding="4" font-size="18" text-align-x="center" text-align-y="middle"
  font-color="#153">Ready &amp; running</text>
```

Text uses the host's default Skia font, or an installed font selected by `font-family`. `font-size` defaults to 16 pixels. The text color defaults to black, with `font-color` taking precedence over `fill`.

`text-align-x` accepts `left`, `center`, and `right`. `text-align-y` accepts `top`, `middle`, and `bottom`. The defaults are left and top. Explicit newlines advance by the font's line spacing. Text is clipped to the box after padding.

Use `canvas.setAttribute(surface, "status", "text", "Finished")` to replace the content. Run `node custom-test/skia-scene-text/run.js` to build the Windows probe and compare its updated and freshly rendered PNGs.

## Shape labels and wrapping

Closed shapes can put text above their fill and outline using direct character data or the `text` attribute. Labels default to white and are centered horizontally and vertically. `font-color` controls the label independently of the fill. Each copy of a repeated shape gets its own label, clipped to its padded box.

```xml
<rectangle id="panel" w="92" h="56" padding="4" fill="#246" font-size="16">
  Jayess native layout
</rectangle>
```

Both labels and text boxes default to `text-wrap="wrap"`. Wrapping preserves spaces and explicit line breaks. A separator at a soft wrap stays in the text and contributes to caret positioning. Words wider than the padded box can be clipped or viewed with horizontal scrolling. Set `text-wrap="nowrap"` to break lines at explicit newlines.

Run `node custom-test/skia-scene-label/run.js` to compare automatic wrapping with explicit line breaks and verify label updates.

Use `text-input` and `mouse-select` to make scene text interactive. [Scene input](scene-input.md)
