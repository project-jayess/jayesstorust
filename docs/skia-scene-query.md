# XML scene element queries

`findElement(surface, id)` looks up a stable ID in the scene attached by
`renderScene` or `drawScene`. It can find groups and hidden elements.
A missing ID or a surface without a scene returns `null`.

`hitElement(surface, x, y)` returns the topmost visible drawable with
an ID at a surface coordinate, or `null`. `hitElements(surface, x, y)`
returns an immutable sequence in reverse paint order. Repeated copies
from one element produce a single result. Points outside the surface,
including nonfinite coordinates, produce no hits.

All three helpers provide element snapshots with `id`, `tag`, and an
`attributes` dictionary of XML strings. Use the ID with `setAttribute`
or `setAttributes` to update the attached scene. Later queries reflect
the new layout. [Scene updates](skia-xml-scene.md#updating-a-scene)

```js
import { print } from "jayess:console";
import { hitElement, renderScene, setAttribute } from "jayess:canvas";

function main() {
  const surface = renderScene(
    '<scene w="80" h="60"><ellipse id="target" x="8" y="8" w="30" h="30" fill="#49a"/></scene>'
  );
  const hit = hitElement(surface, 20, 20);
  if (hit === null) { return 1; }
  setAttribute(surface, hit.id, "fill", "#fd7");
  print(hit.id);
  return 0;
}
```

Hit testing uses the same placement, fill paths, and outline geometry as
scene drawing. Text and labels use their clipped content boxes, and
images use their placed rectangles. Scene queries use surface coordinates
independently of immediate drawing transforms and clips.
[XML layout](skia-xml-layout.md) · [Canvas drawing state](canvas-state.md)

Run `node custom-test/skia-scene-query/run.js` to compare the two
compiler modes and build the probe. The executable in
`custom-test/skia-scene-query/dist/` prints `42` after checking paint
order, geometry, snapshot isolation, reflow, and clipping.
