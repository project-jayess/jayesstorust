import * as gpu from "jayess:gpu";
import { print } from "jayess:console";
import { frameChecks } from "./frames.js";
import { resourceChecks } from "./resources.js";
import { drawSample } from "./drawing.js";

function main() {
  const device = gpu.createDevice({ backend: "validation" });
  const caps = gpu.deviceCapabilities(device);
  if (caps.backend !== "validation" || caps.hardware || !caps.draw || caps.maxBufferSize <= 0) {
    throw "unexpected validation capabilities";
  }
  frameChecks(device);
  resourceChecks(device);
  const surface = gpu.createOffscreenSurface({ width: 32, height: 32 });
  const frame = gpu.beginFrame(device, surface);
  drawSample(device, frame, true);
  if (gpu.endFrame(frame) !== null) { throw "validation emitted a raster"; }
  print(42);
  return 42;
}
