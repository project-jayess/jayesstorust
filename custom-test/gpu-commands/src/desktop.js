import * as gpu from "jayess:sokol";
import * as window from "jayess:window";
import { getPixel } from "jayess:canvas";
import { print } from "jayess:console";
import { drawSample } from "./drawing.js";

function main() {
  const device = gpu.createDevice({ backend: "auto" });
  const deviceCaps = gpu.deviceCapabilities(device);
  print(deviceCaps.backend);
  const view = window.create({ title: "Jayess GPU presentation", width: 128, height: 80 });
  const surface = gpu.createSurface(view);
  const caps = gpu.surfaceCapabilities(surface);
  if (!caps.windowBacked || caps.width <= 0 || caps.height <= 0 || caps.format !== "rgba8unorm") {
    throw "window surface unavailable";
  }
  const frame = gpu.beginFrame(device, surface);
  gpu.clear(frame, { red: 20, green: 31, blue: 42, alpha: 1 });
  if (deviceCaps.draw) { drawSample(device, frame, false); }
  const painted = gpu.endFrame(frame);
  if (painted === null) { throw "frame did not produce pixels"; }
  const pixel = getPixel(painted, 10, 10);
  const expected = deviceCaps.draw ? 42 : 20;
  if (pixel?.red !== expected) { throw "GPU frame pixels differ"; }
  window.show(view);
  var attempts = 0;
  while (!window.shouldClose(view) && attempts < 80) {
    const event = window.waitEvent(view, 80);
    if (event?.type === "presented") {
      window.close(view);
      print(42);
      return 42;
    }
    attempts++;
  }
  window.close(view);
  throw "GPU frame did not present";
}
