# GPU resources and draws

Create a buffer with `createBuffer(device, { size, usage })`. Use a positive byte size and `"vertex"`, `"index"`, `"uniform"`, or `"storage"` usage. `uploadBuffer(buffer, bytes)` copies a `jayess:bytes` value up to the buffer's capacity and zero-fills the remaining bytes. `bufferBytes(buffer)` reads a copy of the last uploaded host data.

Create an `rgba8unorm` texture with `createTexture(device, { width, height })`. `uploadImage(texture, image)` copies the pixels from a same-sized Jayess image. In WGSL, bind such textures as `texture_2d<f32>` in group zero and read them with `textureLoad`.

`createShader(device, { stage, source, entry })` accepts WGSL with a `"vertex"` or `"fragment"` entry point. `entry` defaults to `"main"`. The compiler package uses Naga to validate WGSL and wgpu to compile the pipeline for the selected graphics backend. [Naga WGSL support](https://docs.rs/crate/naga/26.0.0)

```js
const pipeline = gpu.createPipeline(device, {
  vertex, fragment, primitive: "triangle-list",
  vertexLayouts: [{ stride: 8, attributes: [{ location: 0, offset: 0, format: "float32x2" }] }],
});
gpu.draw(frame, pipeline, {
  vertexCount: 3, vertexBuffers: [{ buffer }], textures: [{ slot: 0, texture }],
});
```

Pipelines accept `"triangle-list"` and `"line-list"`. Each optional vertex layout describes a byte stride and the attributes read from that slot. Attribute formats include `float32`, `float32x2`, `float32x3`, `float32x4`, and `unorm8x4`.

Draws resolve omitted slots using the descriptor position. They require the frame's device, vertex usage and enough data for the requested vertices, and a texture upload for each declared texture binding. An optional `instanceCount` defaults to one.

The [GPU command probe](gpu-frames.md) includes working vertex and fragment shaders with a vertex buffer and uploaded texture.
