import { print } from "jayess:console";
import { rgba } from "jayess:color";
import { getEnv } from "jayess:process";
import * as canvas from "jayess:canvas";
import * as gpu from "jayess:gpu";
import * as image from "jayess:image";

function readback(surface) {
  const untouched = image.getPixel(surface, 0, 0);
  if (untouched === null || untouched.alpha !== 0) { return false; }
  canvas.fillRect(surface, 2, 1, 1, 1, rgba(42, 20, 10, 1));
  const encoded = image.encodePng(surface);
  const decoded = image.decodePng(encoded);
  const raster = gpu.createCanvas(4, 4, "software");
  canvas.drawImage(raster, surface, 0, 0);
  const pixel = image.getPixel(decoded, 2, 1);
  const copied = image.getPixel(raster, 2, 1);
  return gpu.backend(raster) === "software" && pixel?.red === 42 && copied?.red === 42 &&
    pixel?.green === 20 && copied?.blue === 10;
}

function unavailable() {
  try {
    gpu.createCanvas(4, 4, "direct3d12");
  } catch (message) {
    return message === "gpu.createCanvas: Direct3D 12 is unavailable";
  }
  return false;
}

function main() {
  const surface = gpu.createCanvas(4, 4);
  const backend = gpu.backend(surface);
  if (backend !== "software" && backend !== "direct3d12") { return 1; }
  if (getEnv("JAYESS_DISABLE_GPU") === "1" && (backend !== "software" || !unavailable())) { return 2; }
  if (!readback(surface)) { return 3; }
  print(backend);
  print(42);
  return 42;
}
