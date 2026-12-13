# Skia XML shape styling

Use `corners` on a rectangle to round its fill and outline. The attribute takes one to four space-separated, nonnegative pixel radii. Skia scales oversized radii to fit the rectangle.

| Values | Corners |
| --- | --- |
| One | All corners |
| Two | Top-left and bottom-right, then top-right and bottom-left |
| Three | Top-left, top-right and bottom-left, then bottom-right |
| Four | Top-left, top-right, bottom-right, bottom-left |

```xml
<rectangle x="8" y="8" w="72" h="48" corners="16 4"
  fill="#fd7" outline="#123" outline-thickness="4"
  opacity="0.5" outline-opacity="0.5" />
```

Both opacity attributes default to one and accept numbers from zero through one. `opacity` scales each paint's alpha. `outline-opacity` multiplies the outline alpha again, leaving the fill alone. Skia composites the fill and outline in that order.

Update these attributes by stable ID with `canvas.setAttribute` or `canvas.setAttributes`. Invalid radii or opacity values reject the entire update. Rounded rectangles use a full redraw when a dirty region overlaps them so Skia preserves antialiased coverage.

Run `node custom-test/skia-scene-style/run.js` to build the probe and produce PNG comparisons in its `dist` directory.

## Gradients

Use `fill-gradient` on a closed shape with a direction and at least two
semicolon-separated colors. `horizontal` runs left to right, `vertical`
runs top to bottom, and `sweep` rotates clockwise around the center.
The stops are evenly spaced. Use `fill-gradient` with `opacity` and a
separate `outline` when needed.

```xml
<ellipse w="48" h="48" fill-gradient="sweep;#f00;#0f0;#00f;#f00" />
```

## Shadows

Closed shapes accept `shadow="offsetX offsetY [blur] [spread] color"`. The signed offsets are in pixels. Blur is the Skia Gaussian sigma and spread is the outward expansion in pixels. Both are nonnegative and default to zero. The shadow color sets its alpha independently of the shape paints.

```xml
<rectangle w="72" h="48" corners="6" fill="#fd7"
  shadow="8 10 2 3 rgba(20, 30, 80, 0.6)" />
```

Scene colors also accept `rgb(r,g,b)` and `rgba(r,g,b,a)`, with integer channels from zero through 255 and alpha from zero through one. When an update changes a visible scene with shadows, Skia redraws the full surface to clear the old blur and preserve draw order.

Run `node custom-test/skia-scene-shadow/run.js` to verify shadow movement, invalid-update rollback, and removal.
