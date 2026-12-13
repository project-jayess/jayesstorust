import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { packFont, registerFont } from "jayess:font";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { dispatchScaled, verifyScaledEntry } from "./scale-input.js";
import { galleryScene } from "./view.js";

function runGallery({ width, height }, smoke) {
  const state = { city: "", saves: 0, alerts: false, period: "", accent: 49 };
  const surface = canvas.renderScene(galleryScene(state));
  const view = window.create({ title: "Jayess GUI gallery", width, height });
  window.show(view);
  window.requestRender(view, surface);
  var attempts = 0;
  var tested = false;
  while (!window.shouldClose(view)) {
    if (smoke && attempts === 90) { throw "Gallery window did not present its updated scene"; }
    attempts = attempts + 1;
    const event = window.waitEvent(view, 50);
    if (event !== null) {
      if (dispatchScaled(surface, { event, view })) {
        canvas.setAttribute(surface, "activity", "text",
          `Saved ${state.saves} times  ·  Alerts ${state.alerts ? "on" : "off"}  ${state.period}`);
        window.requestRender(view, surface);
      }
      if (smoke && event.type === "presented") {
        if (!tested) {
          verifyScaledEntry(surface, { view, state });
          tested = true;
          window.requestRender(view, surface);
        } else { window.requestClose(view); }
      }
    }
    if (canvas.tickTextCursor(surface)) { window.requestRender(view, surface); }
  }
  window.close(view);
}

function main() {
  registerFont(packFont("./fixture.ttf", { name: "gallery-ui", size: 14 }));
  var smoke = false;
  for (const arg of argv()) { if (arg === "--smoke") { smoke = true; } }
  runGallery({ width: 850, height: 568 }, smoke);
  if (smoke) {
    runGallery({ width: 680, height: 454 }, true);
    print("Gallery presented and accepted themed input at both window sizes.");
  }
  return 42;
}
