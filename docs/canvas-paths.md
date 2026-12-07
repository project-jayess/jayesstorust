# Canvas paths

Use `drawPolyline` for an open chain, `drawPolygon` for a closed outline, and `fillPolygon` for a filled shape. `drawTriangle` and `fillTriangle` require exactly three points. A polyline needs at least two points and a polygon needs at least three.

Each operation accepts a canvas, an array or sequence of point objects with numeric `x` and `y` fields, and a [canvas color](canvas-drawing.md). Outline operations also accept `{ strokeWidth: 2 }` and default to a one-pixel stroke. Coordinates use the active [canvas transform and clip](canvas-state.md).

The compiler checks point field types during transpilation. A point count outside the operation's supported range or a non-finite coordinate raises a catchable Jayess error at runtime.

Run `node custom-test/canvas-paths/run.js` to verify open and closed paths, fills, clipping, and an invalid triangle. The probe prints `42` and saves the executable under `custom-test/canvas-paths/dist`.
