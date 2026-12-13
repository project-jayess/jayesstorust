import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import * as webview from "jayess:webview";
import { packFont, registerFont } from "jayess:font";
import { get, mutable, pop, push } from "jayess:array";
import { argv } from "jayess:process";
import { dirname, join } from "jayess:path";
import { millis } from "jayess:time";
import { initialState, updatePage, updateStatus } from "./app-state.js";
import { createBrowser } from "./browser.js";
import { drawingSamples } from "./drawing.js";
import { imageSamples } from "./image-samples.js";
import { dispatchScaled } from "./scale-input.js";
import { smoke } from "./smoke.js";
import { closePlayers, openPlayers } from "./players.js";

function options() {
  const args = mutable([""]);
  pop(args);
  for (const arg of argv()) { push(args, arg); }
  const media = join(dirname(get(args, 0) ?? "."), "media");
  return { smoke: get(args, 1) === "--smoke", media: get(args, 2) ?? media,
    url: get(args, 3) ?? "", shots: get(args, 4) ?? "" };
}

function interactive(app) {
  const { host, surface, state } = app;
  var previous = millis();
  while (!window.shouldClose(host)) {
    const event = window.waitEvent(host, 24);
    if (event !== null) {
      if (dispatchScaled(surface, { event, view: host })) { window.requestRender(host, surface); }
    }
    updatePage(app);
    const current = millis();
    if (state.page === "images" && state.playing && canvas.tickAnimations(surface, current - previous)) {
      window.requestRender(host, surface);
    }
    previous = current;
    if (canvas.tickTextCursor(surface)) { window.requestRender(host, surface); }
    updateStatus(app);
  }
}

function main() {
  const settings = options();
  registerFont(packFont("./fixture.ttf", { name: "qa-ui", size: 15 }));
  registerFont(packFont("./media/glyphs.json", { name: "qa-bitmap" }));
  const samples = imageSamples(settings.media);
  const drawing = drawingSamples();
  const host = window.create({ title: "Skia GUI full test", width: settings.smoke ? 900 : 1024,
    height: settings.smoke ? 632 : 720 });
  const web = createBrowser(host);
  const surface = canvas.create(1024, 720);
  const players = openPlayers(settings.media);
  const videoFrame = canvas.create(1, 1);
  const app = { host, surface, web, state: initialState(), samples, drawing, players, videoFrame };
  try {
    window.show(host);
    updatePage(app);
    if (settings.smoke) { smoke(app, settings); }
    else { interactive(app); }
  } finally {
    closePlayers(players);
    webview.close(web);
    window.close(host);
  }
  return settings.smoke ? 42 : 0;
}
