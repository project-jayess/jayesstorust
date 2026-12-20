import * as window from "jayess:window";
import { fromArray } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const view = window.create({ title: "Frame scheduling", width: 80, height: 60 });
  if (window.currentFps(view) !== 60 || window.measuredFps(view) !== 0) { throw "initial frame clock"; }
  window.setFps(view, 24);
  if (window.currentFps(view) !== 24 || window.measuredFps(view) !== 0) { throw "target changed measurements"; }
  var order = "";
  var target = 0;
  const removed = window.requestFrame(view, (view) => { throw "ran a cancelled frame"; });
  if (!window.cancelFrame(view, removed) || window.cancelFrame(view, removed)) { throw "frame cancellation"; }
  window.requestFrame(view, (active) => {
    order = `${order}first`;
    if (!window.cancelFrame(active, target)) { throw "could not cancel a later callback"; }
    window.requestFrame(active, (next) => {
      order = `${order}/next`;
      window.requestRender(next, fromArray([20, 30, 50, 255]), 1, 1);
    });
    if (window.runFrame(active)) { throw "frame dispatch reentered"; }
  });
  target = window.requestFrame(view, (active) => { throw "ran staged cancellation"; });
  window.show(view);
  window.runFrame(view);
  if (order !== "first") { throw "queued work ran in the wrong frame"; }
  window.runFrame(view);
  if (order !== "first/next") { throw "follow-up frame did not run once"; }
  var presents = 0;
  var attempts = 0;
  while (presents < 2 && attempts < 80) {
    const event = window.waitEvent(view, 80);
    if (event?.type === "presented") {
      presents++;
      if (presents === 1) {
        window.hide(view);
        window.show(view);
      }
    }
    attempts++;
  }
  if (presents !== 2 || window.measuredFps(view) <= 0) { throw "presentations did not update measured FPS"; }
  const stats = window.presentationStats(view);
  if (stats.frames < 2 || stats.cachedPresents < 1) { throw "cached presentations were not counted"; }
  window.close(view);
  print(42);
  return 42;
}
