import { draw, release } from "rust:triangle";
import { print } from "jayess:console";
import { argv, exit } from "jayess:process";
import { addEventListener, requestClose } from "jayess:window";

export function start(ui) {
  var verify = false;
  for (const argument of argv()) { if (argument === "--verify") { verify = true; } }
  const state = { running: true, warm: false, ready: false, frames: 0, attempts: 0 };
  ui.onRequest((job, payload) => {
    if (job === "pause") { state.running = !state.running; }
    if (job === "palette") { state.warm = !state.warm; }
    if (job === "ready") { state.ready = payload === "panel ready"; }
    return state.running ? "Running" : "Paused";
  });
  if (verify) { ui.run("document.querySelector('#pause').click(); document.querySelector('#palette').click();"); }
  const attached = ui.attachRenderer(260, (host, frame) => {
    if (frame.closing) {
      release(host);
      if (verify && !(state.ready && !state.running && state.warm && state.frames >= 20)) { exit(1); }
      return false;
    }
    if (state.attempts === 0) {
      addEventListener(host, "keyDown", (event, active) => {
        if (event.key === "escape") { requestClose(active); }
      });
    }
    const presented = draw(host, frame.viewportWidth, frame.deltaSeconds, state.running, state.warm);
    if (presented) { state.frames = state.frames + 1; }
    state.attempts = state.attempts + 1;
    if (verify && state.ready && !state.running && state.warm && state.frames >= 20) {
      print("GPU frames and browser request verified");
      requestClose(host);
    } else if (verify && state.attempts >= 600) {
      print("GPU probe timed out");
      requestClose(host);
    }
    return presented;
  });
  return attached ? 0 : 1;
}
