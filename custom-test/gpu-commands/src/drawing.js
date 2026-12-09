import * as gpu from "jayess:gpu";
import * as bytes from "jayess:bytes";
import * as canvas from "jayess:canvas";

function makePipeline(device) {
  const vertex = gpu.createShader(device, {
    stage: "vertex",
    source: "@vertex fn main(@location(0) pos: vec2<f32>) -> @builtin(position) vec4<f32> { return vec4<f32>(pos, 0.0, 1.0); }",
  });
  const fragment = gpu.createShader(device, {
    stage: "fragment",
    source: "@group(0) @binding(0) var picture: texture_2d<f32>; @fragment fn main() -> @location(0) vec4<f32> { return textureLoad(picture, vec2<i32>(0, 0), 0); }",
  });
  return gpu.createPipeline(device, { vertex, fragment, primitive: "triangle-list",
    vertexLayouts: [{ stride: 8, attributes: [{ location: 0, offset: 0, format: "float32x2" }] }],
  });
}

export function drawSample(device, frame, validate) {
  const pipeline = makePipeline(device);
  const buffer = gpu.createBuffer(device, { size: 24, usage: "vertex" });
  // Three little-endian float32x2 points cover the frame.
  gpu.uploadBuffer(buffer, bytes.fromArray([
    0, 0, 128, 191, 0, 0, 128, 191, 0, 0, 64, 64,
    0, 0, 128, 191, 0, 0, 128, 191, 0, 0, 64, 64,
  ]));
  const texture = gpu.createTexture(device, { width: 1, height: 1 });
  if (validate) {
    try {
      gpu.draw(frame, pipeline, { vertexCount: 3, vertexBuffers: [{ buffer }], textures: [{ texture }] });
      throw "bound an uninitialized texture";
    } catch (error) {
      if (error === "bound an uninitialized texture") { throw error; }
    }
  }
  const image = canvas.create(1, 1);
  canvas.clear(image, { red: 42, green: 120, blue: 210, alpha: 1 });
  gpu.uploadImage(texture, image);
  if (validate) {
    const wrong = gpu.createBuffer(device, { size: 24, usage: "uniform" });
    try {
      gpu.draw(frame, pipeline, { vertexCount: 3, vertexBuffers: [{ buffer: wrong }], textures: [{ texture }] });
      throw "bound a uniform buffer as vertex data";
    } catch (error) {
      if (error === "bound a uniform buffer as vertex data") { throw error; }
    }
  }
  gpu.draw(frame, pipeline, { vertexCount: 3, vertexBuffers: [{ buffer }], textures: [{ slot: 0, texture }] });
}
