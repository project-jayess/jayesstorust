import * as gpu from "jayess:gpu";
import * as bytes from "jayess:bytes";
import * as canvas from "jayess:canvas";

export function resourceChecks(device) {
  const buffer = gpu.createBuffer(device, { size: 5, usage: "storage" });
  gpu.uploadBuffer(buffer, bytes.fromArray([1, 2, 3, 4, 5]));
  gpu.uploadBuffer(buffer, bytes.fromArray([42, 7]));
  if (!bytes.equals(gpu.bufferBytes(buffer), bytes.fromArray([42, 7, 0, 0, 0]))) {
    throw "short upload did not zero the tail";
  }
  try {
    gpu.uploadBuffer(buffer, bytes.fromArray([1, 2, 3, 4, 5, 6]));
    throw "accepted oversized upload";
  } catch (error) {
    if (error === "accepted oversized upload") { throw error; }
  }
  const texture = gpu.createTexture(device, { width: 1, height: 1, format: "rgba8unorm" });
  try {
    gpu.uploadImage(texture, canvas.create(2, 1));
    throw "accepted wrong image dimensions";
  } catch (error) {
    if (error === "accepted wrong image dimensions") { throw error; }
  }
}
