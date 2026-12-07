# Optional GPU rendering

Keep Skia software rendering available through `jayess:canvas` and keep window presentation in `jayess:window`. The [current rendering architecture](../docs/gui-skia.md) reserves `jayess:gpu` for optional acceleration. The original backend's GPU and Sokol APIs are design input for the Rust port.

## Resource and frame model

| Planned layer | Carried-forward behavior |
| --- | --- |
| Device and surface | `createDevice(options)` selects a backend. `createSurface(window)` creates a window-backed surface. Report capabilities and distinguish automatic software fallback from an unavailable explicitly requested backend. |
| Buffers | `createBuffer(device, { size, usage })` uses positive byte sizes and vertex, index, uniform, or storage usage. `uploadBuffer` validates byte values and capacity. Short uploads zero-fill the rest. |
| Textures | Start with `rgba8unorm`. `uploadImage(texture, image)` copies pixels from a same-sized Jayess image into the resource. |
| Shaders and pipelines | `createShader(device, { stage, source })` accepts a vertex or fragment program. `createPipeline` accepts a shader pair and triangle or line primitives. Shader format and target support belong to the chosen backend. |
| Frames | `beginFrame`, `clear`, `draw`, and `endFrame` enforce one open-to-ended lifecycle. Ending a frame is the presentation boundary. |

Validate draw bindings against frame ownership and backend capabilities. The original resource descriptor used `vertexBuffers: [{ slot, buffer }]` and `textures: [{ slot, texture }]`. The buffer must have vertex usage and the texture must have uploaded pixels. Omitted slots default to descriptor positions.

## Build order

1. Use a deterministic validation backend for command and resource tests. Validation and host capability reporting should remain explicit.
2. Add one real presentation adapter through an existing window handle. Verify clear and presentation before adding shader, resource, and draw support. Keep backend-specific handles behind Jayess ownership.
3. Add optional Skia GPU surfaces and verify automatic software fallback. Retain independent tests for CPU pixels and host-backed frame presentation. [Rendering checklist](../checklist.md#skia-gui-and-rendering)

## Sokol option

The previous `jayess:sokol` offered a managed facade over the established window and GPU handles and opt-in access to a pinned native SDK. If retained in Rust, share the same handles, diagnostics, and native reachability as the ordinary APIs. Keep window-only imports independent of GPU support. Raw SDK wiring, version metadata, and licensing belong in a separate native integration slice.
