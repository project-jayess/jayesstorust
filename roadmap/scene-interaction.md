# XML scene interaction

The Rust backend already supports [retained XML scenes and damage-aware updates](../docs/skia-xml-scene.md) and [window listeners and scheduled frames](../docs/window-callbacks.md). The preceding backend supplies several interaction contracts worth carrying forward.

## Hit tests and events

- `findElement` resolves a stable scene ID. `hitElement` returns the topmost visible ID-bearing element at a point. `hitElements` returns all matches, topmost first. Apply transforms, clipping, and shape geometry consistently with drawing.
- Forward normalized window events to scene dispatch. Keep window listeners, scene listeners, and element state explicit. Integrate mutations with incremental repaint and the window's deferred presentation.
- Preserve the option to embed static scene and image assets through `packXml(path)` and `packImage(path)`. Use the existing compile-time asset path and keep runtime loading explicit.

## Text input

- Use committed `textInput` text for insertion and `keyDown` for navigation, deletion, and shortcuts. Keep host layout, dead keys, modifiers, and Unicode input intact.
- A focused editable element can store a caret and a temporary pointer selection. Keep a persistent XML selection independent from the temporary selection. Ctrl+A or Meta+A selects the complete text for a selectable focused element. Selection changes emit an event that the app can use for clipboard actions.
- Share measured line geometry between painting, point-to-index hit testing, vertical navigation, and caret scrolling. Preserve visual-line affinity at a wrap boundary and the desired horizontal position when crossing short lines. Use original text offsets when lines contain repeated text.
- Preserve spaces during wrapping and normalize committed newline input. Group undo history by editing session and keep redo behavior explicit. Use a monotonic frame time for caret blink and repaint only when the visible state changes.

## Scrolling and frames

- Keep overflow axes independent. `auto` and `scroll` allow offsets. `hidden` and `visible` keep that axis at the origin. Track clicks, thumb drags, wheel input, and caret-follow use the same range and clamping rules.
- Use horizontal wheel deltas when available. On horizontal-only panes, vertical wheel input can drive the horizontal range. A nested pane only consumes a wheel event when its offset actually changes.
- Scroll caret geometry into view on enabled axes, including visible width and height. Queue a repaint only for changed content. Use an interactive probe to verify host input, wrapped caret movement, scroll offsets, redraw, and presentation together.
- Lightweight renderer counters can keep full redraws, dirty-region redraws, scroll copies, and cached presents distinguishable in performance probes.
- The prior window surface separated target FPS from measured throughput, and exposed cancellation for pending frame work. Build any `setFps`, `currentFps`, `cancelFrame`, or `runFrame` follow-up around the current dispatch loop and one-shot callback ownership.
