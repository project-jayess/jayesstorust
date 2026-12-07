# Fonts in XML scenes

Use `font-family="name"` on a `<text>` element or shape label to select a font registered through [`jayess:font`](font-registry.md). Registered names take precedence over host families. If Skia cannot resolve a name, the scene uses the active Jayess default. With an omitted family or `font-family="default"`, the scene tries the host default before falling back.

Registered bitmap and vector fonts keep their natural size when `font-size` is omitted. Set `font-size` to scale a registered bitmap font by its glyph cell height or a vector font by its configured size. Existing wrapping, alignment, padding, and clipping use the selected font's metrics.

Run `node custom-test/skia-scene-font-registry/run.js` to verify named font selection, scaling, fallback on a shape label, and redraw after a text update. It compares both compiler modes and prints `42`.
