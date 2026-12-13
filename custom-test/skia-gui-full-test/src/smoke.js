import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { print } from "jayess:console";
import { join } from "jayess:path";
import { millis } from "jayess:time";
import { updatePage } from "./app-state.js";
import { dispatchScaled } from "./scale-input.js";
import { attribute, click, smokeControls } from "./smoke-input.js";
import { smokeColorsAndClocks, smokeDates } from "./smoke-pickers.js";
import { smokeBrowser } from "./smoke-browser.js";
import { smokeMedia } from "./smoke-media.js";

function scaledInput({ host, surface }) {
  const field = canvas.elementBounds(surface, "search-field");
  if (field === null) { throw "Search field is not visible"; }
  const x = (field.x + 20) * window.width(host) / canvas.width(surface);
  const y = (field.y + 12) * window.height(host) / canvas.height(surface);
  dispatchScaled(surface, { view: host, event: { type: "mouseDown", x, y, button: "left" } });
  dispatchScaled(surface, { view: host, event: { type: "mouseUp", x, y, button: "left" } });
  if (canvas.focusedElement(surface) !== "search-field") { throw "Scaled input missed the search field"; }
}

function visit(app, page, shots) {
  click(app.surface, `tab-${page}`);
  updatePage(app);
  if (shots !== "" && !canvas.savePng(app.surface, join(shots, `${page}.png`))) {
    throw `Could not save the ${page} snapshot`;
  }
}

export function smoke(app, { url, shots }) {
  const { host, surface, state, samples, drawing } = app;
  const deadline = millis() + 6000;
  var presented = false;
  while (!presented && millis() < deadline) { presented = window.waitEvent(host, 25)?.type === "presented"; }
  if (!presented) { throw "The workbench did not present its first frame"; }
  visit(app, "controls", shots);
  scaledInput(app);
  smokeControls(app);
  visit(app, "dates", shots);
  smokeDates(app);
  visit(app, "color", shots);
  smokeColorsAndClocks(app);
  visit(app, "canvas", shots);
  if (!drawing.checked) { throw "Canvas clipping, measurement, or pixel readback failed"; }
  click(surface, "patch-layout");
  updatePage(app);
  if (state.flowVisible || attribute(surface, "flow-last", "visible") !== "false") { throw "Flex reflow patch failed"; }
  print(`Canvas shapes, scene patch, fonts, clipping, and ${drawing.backend} readback passed`);
  visit(app, "images", shots);
  if (!samples.checked || !canvas.tickAnimations(surface, 300)) { throw "Raster codecs or animation clock failed"; }
  click(surface, "switch-image");
  updatePage(app);
  if (attribute(surface, "swap-image", "src") !== "jpg") { throw "Raster source did not update"; }
  if (shots !== "" && !canvas.savePng(surface, join(shots, "images-advanced.png"))) { throw "Could not save animation snapshot"; }
  print("Raster formats, transforms, WebP encoding, and native playback passed");
  visit(app, "media", shots);
  smokeMedia(app, shots);
  smokeBrowser(app, url);
}
