# Standard library architecture

The Rust compiler ships [console I/O](console.md), [Skia image and canvas drawing](skia-canvas.md), [XML scenes](skia-xml-scene.md), and [native windows](window.md). The [porting inventory](standard-library-matrix.md) tracks the remaining library surfaces.

Reserve `jayess:*` for standard-library imports. Write higher-level functions in Jayess when possible. Keep Rust runtime primitives focused on operations that need native platform facilities or value representations Jayess cannot yet express.

Validate each library slice through import resolution, Rust generation, and native execution. When an import names individual exports, preserve their reachable dependencies and required initialization. See the [language design](../Jayess.md) for the rules governing whole-module emission.

For rendering, keep color and image operations separate from Skia canvas drawing, native window presentation, and optional GPU acceleration. Keep canvas usable without a live window and use XML for the scene-rendering surface. [Skia architecture](gui-skia.md) · [GPU checklist](../checklist.md#optional-gpu-rendering)
