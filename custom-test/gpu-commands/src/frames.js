import * as gpu from "jayess:gpu";

export function frameChecks(device) {
  const surface = gpu.createOffscreenSurface({ width: 8, height: 5 });
  const caps = gpu.surfaceCapabilities(surface);
  if (caps.windowBacked || caps.width !== 8 || caps.height !== 5) { throw "bad offscreen dimensions"; }
  const frame = gpu.beginFrame(device, surface);
  try {
    gpu.beginFrame(device, surface);
    throw "accepted two open frames";
  } catch (error) {
    if (error === "accepted two open frames") { throw error; }
  }
  gpu.clear(frame, { red: 20, green: 31, blue: 42, alpha: 1 });
  gpu.endFrame(frame);
  try {
    gpu.endFrame(frame);
    throw "ended the same frame twice";
  } catch (error) {
    if (error === "ended the same frame twice") { throw error; }
  }
  const following = gpu.beginFrame(device, surface);
  gpu.endFrame(following);
}
