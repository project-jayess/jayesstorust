# Canvas curves and capsules

- `quadraticCurve(canvas, x1, y1, controlX, controlY, x2, y2, color, options?)` strokes a Bézier curve with one control point.
- `bezierCurve(canvas, x1, y1, c1x, c1y, c2x, c2y, x2, y2, color, options?)` strokes a cubic Bézier curve with two control points.
- `drawCapsule(canvas, x, y, width, height, color, options?)` strokes a capsule. `fillCapsule(canvas, x, y, width, height, color)` fills the same shape. The end radius is half the smaller dimension.

Strokes default to one pixel. Pass `{ strokeWidth: 4 }` to set a different width. Skia applies the active [canvas transform and clip](canvas-state.md). Non-finite coordinates and negative capsule dimensions raise catchable Jayess errors.

Run `node custom-test/canvas-curves/run.js` to compare transpile-only output with the native build and check curve coverage, clipping, and capsule pixels. The probe prints `42` and saves its executable under `custom-test/canvas-curves/dist`.
