# Scene rendering metrics

`canvas.sceneRenderStats(surface)` counts work since the first XML scene was drawn on that surface. Read `fullRedraws` for full raster passes, `dirtyRedraws` for clipped passes, and `scrollCopies` for retained viewport pixels copied in a scroll update.

An isolated software pane of plain rectangles can copy the retained portion for an integral scroll. The renderer repaints the exposed strips and scrollbar tracks. Overlap, complex geometry, fractional offsets, or unavailable retained pixels use a full repaint.

`window.presentationStats(view)` returns the total successful canvas presentations in `frames` and the subset that reused a retained snapshot in `cachedPresents`. Read `window.measuredFps(view)` for recent native presentation throughput.

The scroll probe compares copied pixels against a full redraw. The frame control probe verifies reuse of a retained snapshot on a native redraw. [Scrolling probe](scene-scrolling.md) · [Frame control probe](window-callbacks.md)
