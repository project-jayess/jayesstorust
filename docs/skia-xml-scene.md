# Skia XML scenes

Jayess source can express scenes directly with JSX-style tags. [Scene markup](scene-markup.md)

`canvas.parseScene(xml)` prepares reusable scene data. `canvas.drawScene(surface, scene)` redraws an existing surface, and `canvas.renderScene(xml)` creates a surface at the scene dimensions and draws it. Present a new snapshot with `window.present(view, surface)` after redrawing.

```xml
<scene width="320" height="180" background="#141f32" layout="none">
  <group x="16" y="18">
    <rectangle x="16" y="18" width="256" height="108" fill="#35c9ac"/>
    <ellipse x="96" y="30" width="96" height="84" fill="#ffd777"/>
  </group>
</scene>
```

The root may be `scene` or `canvas` and requires width and height. Groups provide a local coordinate space. Scenes and groups support explicit placement and row and column flow. Skia draws shapes in XML order over the declared background. Unsupported elements, attributes, and malformed XML report runtime diagnostics. The internal XML tree parser runs with DTD processing disabled. [XML flow layout](skia-xml-layout.md)

| Shape | Geometry |
| --- | --- |
| `rectangle`, `ellipse`, `capsule` | Width and height with optional `x` and `y`. Capsule ends use half the smaller dimension as their radius. |
| `semiellipse` | Width and height of an upper half ellipse, with a flat base at the bottom |
| `triangle` | Three point tuples, or a width and height with a top-center vertex and a flat base |
| `polygon` | Three or more point tuples |
| `line`, `polyline` | Exactly two or at least two point tuples, respectively. Use `outline` to color the open path. |
| `pixel` | A one-unit square at `x` and `y`. Its `fill` defaults to black. |

Point tuples use `points="(0,0), (20,4), (10,16)"` and are relative to the element's `x` and `y`, including any group offset. Every shape accepts `visible` and `id`. Closed shapes accept `fill`. Shapes with an outline accept `outline-thickness`, which defaults to one pixel. Colors use `#rgb` or `#rrggbb`. Outlines use round joins.

On shapes and groups, `xy="(10,20)"` overrides both `x` and `y`. On scenes and shapes with box dimensions, `w` and `h` override `width` and `height` independently. A rectangle, ellipse, capsule, or semiellipse with `points` draws a copy at each relative point in list order. All copies share the element ID, so updating its `points` replaces the complete set of anchors.

Rectangles support rounded corners, shape paints support opacity, and closed shapes can cast shadows. [XML shape styling](skia-xml-style.md)

Use a `text` element for clipped standalone text with font and alignment controls. [XML text boxes](skia-xml-text.md)

Use an `image` element with an explicit raster handle map for scene imagery. [XML images](skia-xml-image.md)

Run `node custom-test/skia-xml-scene/run.js` to compare PNGs from automatic rendering and explicit redraw. Additional XML features are tracked in the [checklist](../checklist.md).

## Updating a scene

Use `canvas.setAttribute(surface, id, name, value)` for one attribute and `canvas.setAttributes(surface, id, attributes)` for a fixed object with string values. Both methods keep the target ID stable. A successful update returns `true`. An invalid attribute, unknown ID, or surface without a scene returns `false` and preserves its pixels and scene state. Each surface maintains its own updates, even when several surfaces start from the same parsed scene.

Use `findElement` to look up an ID and `hitElement` or `hitElements` to
query the scene at a surface coordinate. [Element queries](skia-scene-query.md)

Forward window events for pointer state and editing, and configure per-axis overflow on groups and text. [Scene input](scene-input.md) · [Scene scrolling](scene-scrolling.md)

```js
canvas.setAttribute(surface, "tile", "x", "24");
canvas.setAttributes(surface, "tile", { width: "96", fill: "#35c9ac" });
window.present(view, surface);
```

Run `node custom-test/skia-scene-mutation/run.js` to build the native probe and compare PNGs from successful and rejected updates.

An update clips redraws to the combined old and new bounds of changed shapes, with padding for antialiasing. Skia clears that region and repaints intersecting shapes in scene order. An update with no visual change skips painting. The renderer repaints the full surface after immediate-mode drawing or when the dirty region intersects a path or outline that Skia needs to rasterize without a clip.

Run `node custom-test/skia-scene-damage/run.js` to compare partial redraws with full redraws.

Run `node custom-test/skia-scene-shapes/run.js` to render the new shapes and verify an outlined polygon update against a full redraw.

Run `node custom-test/skia-scene-open-shapes/run.js` to render lines, polylines, semiellipses, and pixels and verify stable-ID updates.

Run `node custom-test/skia-scene-geometry/run.js` to compare coordinate aliases and repeated anchors with equivalent explicit shapes.
