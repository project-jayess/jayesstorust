# Skia rendering and native windows

Use Skia via `skia-safe` for Jayess 2D drawing. Start with CPU raster surfaces. The same canvas renderer should work off-screen for image export and in native windows for presentation. Keep the Skia dependency in rendering builds so console programs retain their current dependency footprint. [Rust Skia bindings](https://docs.rs/skia-safe/0.158.0/skia_safe/)

| Layer | Responsibility |
| --- | --- |
| `jayess:image` | Pixel storage, dimensions, and image encoding |
| `jayess:canvas` | Jayess drawing API and XML scene rendering over Skia surfaces |
| `jayess:window` | Window lifecycle, input, DPI changes, and frame presentation through a native adapter |
| `jayess:gpu` | Optional accelerated surfaces and graphics resources |

Use `winit` for native windows and events. The CPU window probe reads pixels from the Skia raster surface and presents them through Softbuffer. It redraws on resize or DPI changes and exits on close. Keep the app responsible for deciding when to redraw and present. Add GPU-backed Skia surfaces through the same boundary. [Winit windowing guide](https://docs.rs/winit/latest/winit/) · [Softbuffer](https://docs.rs/softbuffer/0.4.8/softbuffer/)

## Run the probes

- `node custom-test/skia-canvas/run.js` exercises the packaged [image and canvas APIs](skia-canvas.md). It writes a 320 × 180 PNG and verifies byte-for-byte deterministic output.
- `node custom-test/skia-xml-scene/run.js` compares a complete XML render with an explicit redraw. [XML scene API](skia-xml-scene.md)
- `node custom-test/skia-scene-mutation/run.js` builds the scene mutation probe and compares the resulting PNGs. [XML scene API](skia-xml-scene.md)
- `node custom-test/skia-window-module/run.js` verifies the packaged window lifecycle and prepares an interactive executable. Clicking the window updates the fill of an XML shape by ID. [Window API](window.md)
- `node custom-test/skia-raster/run.js` emits Rust, builds through Cargo, and verifies a 320 × 180 PNG. The executable writes `skia-scene.png` alongside itself.
- `node custom-test/skia-window/run.js` builds the window executable and opens a native window in smoke mode. It closes automatically after the first Skia frame is presented. Run the executable directly to keep the window open until you close it.

```powershell
& .\custom-test\skia-window-module\dist\jayess_program.exe
```

The early raster and window bridge probes use explicit Rust crate imports. Packaged image, canvas, and window operations add their Cargo dependencies when reachable. Additional window and scene work is tracked in the [checklist](../checklist.md).
