# Rectangle layout

Import these helpers from `jayess:layout`. Rectangles are ordinary records with numeric `x`, `y`, `width`, and `height` fields. Coordinates, dimensions, and far edges must be finite. Width and height must be nonnegative.

- `rect(x, y, width, height)` constructs a rectangle.
- `contains(rect, x, y)` includes the left and top edges and excludes the right and bottom edges.
- `intersect(left, right)` returns their positive-area overlap or `null` when they only touch or are disjoint.
- `inset(rect, amount)` moves each edge inward by the given amount. Negative amounts expand the rectangle, and insets beyond half an axis collapse that axis at its midpoint.
- `row(area, count)`, `column(area, count)`, and `grid(area, columns, rows)` return read-only sequences of equal subdivisions in row-major order. A row divides the width, and a column divides the height. Counts must be positive whole numbers.

Run `node custom-test/layout/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/layout/dist/`.
