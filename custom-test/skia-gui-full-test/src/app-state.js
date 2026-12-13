import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import * as webview from "jayess:webview";
import { mutable, snapshot } from "jayess:array";
import { browserCommand, enterBrowser } from "./browser.js";
import { workbench } from "./workbench.js";
import { pausePlayers } from "./players.js";

export function initialState() {
  return { page: "controls", activePage: "", note: "Try each tab. Hover, click, and use Tab to check input.",
    printedNote: "", clicks: 0, checked: false, query: "", quality: "normal", level: 40, motionStart: 0,
    dateChanges: 0, colorChanges: 0, flowVisible: true, patch: false, swapImage: false, updateImage: false,
    playing: true, restart: false, url: "", webCommand: "", webVisible: true };
}

function redraw({ surface, state, samples, web, drawing, players, videoFrame }) {
  const { checked, ...images } = samples;
  canvas.drawScene(surface, canvas.parseScene(workbench({ state, web, backend: drawing.backend, players }),
    { images: { ...images, drawing: drawing.surface, videoFrame } }));
}

export function updatePage(app) {
  const { host, surface, state, web } = app;
  if (state.page !== state.activePage || state.restart) {
    if (state.page !== state.activePage) {
      if (state.activePage === "media") { pausePlayers(app.players); }
      state.note = state.activePage === "" ? state.note : "Try the controls on this tab.";
      state.activePage = state.page;
      state.webVisible = true;
      state.motionStart = 0;
      enterBrowser(web, state.page);
    }
    state.restart = false;
    redraw(app);
    state.printedNote = state.note;
    window.requestRender(host, surface);
  }
  if (state.patch) {
    state.patch = false;
    const visible = state.flowVisible ? "true" : "false";
    const patched = canvas.patchScene(surface, snapshot(mutable([
      { id: "flow-last", name: "visible", value: visible },
      { id: "flow-first", name: "fill", value: state.flowVisible ? "#286789" : "#126863" },
    ])));
    if (!patched) { throw "Scene patch did not apply"; }
    const stats = canvas.sceneRenderStats(surface);
    state.note = `Layout updated · ${stats.dirtyRedraws} dirty redraws · ${stats.fullRedraws} full redraws`;
    window.requestRender(host, surface);
  }
  if (state.updateImage) {
    state.updateImage = false;
    const source = state.swapImage ? "jpg" : "chart";
    if (!canvas.setAttribute(surface, "swap-image", "src", source)) { throw "Image source update failed"; }
    state.note = state.swapImage ? "Reference tile now shows JPEG" : "Reference tile now shows PNG";
    window.requestRender(host, surface);
  }
  if (state.webCommand !== "") {
    browserCommand({ surface, state, web });
    window.requestRender(host, surface);
  }
}

export function updateStatus({ host, surface, state, web }) {
  for (const event of webview.pollEvents(web)) {
    if (state.page === "web") {
      if (event.type === "load") { state.note = "Browser page loaded"; }
      else if (event.type === "error") { state.note = `Browser error ${event.detail}`; }
    }
  }
  if (state.printedNote !== state.note) {
    canvas.setAttribute(surface, "activity", "text", state.note);
    state.printedNote = state.note;
    window.requestRender(host, surface);
  }
}
