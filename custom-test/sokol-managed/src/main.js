import { print } from "jayess:console";
import { clear } from "jayess:canvas";
import { getPixel } from "jayess:image";
import { getEnv } from "jayess:process";
import * as sokol from "jayess:sokol";
import { shouldClose } from "jayess:window";

function verifyWindow(surface) {
  const view = sokol.createWindow({ title: "Sokol managed bindings", width: 160, height: 120 });
  sokol.setWindowTitle(view, "Jayess Sokol probe");
  sokol.presentCanvas(view, surface);
  sokol.requestWindowClose(view);
  const closing = shouldClose(view);
  sokol.closeWindow(view);
  return closing;
}

function main() {
  const surface = sokol.createCanvas(4, 4, "software");
  clear(surface, { red: 42, green: 0, blue: 0, alpha: 1 });
  if (getPixel(surface, 0, 0)?.red !== 42 || sokol.backend(surface) !== "software") { return 1; }
  if (getEnv("JAYESS_SOKOL_WINDOW") === "1" && !verifyWindow(surface)) { return 2; }
  print(42);
  return 42;
}
