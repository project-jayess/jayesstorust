import * as window from "jayess:window";
import { print } from "jayess:console";

function main() {
  const view = window.create({ title: "Jayess window callbacks", width: 160, height: 80 });
  var frames = 0;
  var closes = 0;
  const removed = window.addEventListener(view, "close", (event, active) => {
    closes = closes + 10;
  });
  if (window.removeEventListener(view, "close", removed) !== 1) { return 1; }
  if (window.removeEventListener(view, "close", removed) !== 0) { return 2; }
  window.addEventListener(view, "close", (event, active) => {
    if (event.type === "close" && window.shouldClose(active)) { closes++; }
  });
  window.requestFrame(view, (active) => {
    frames++;
    window.requestFrame(active, (next) => {
      frames++;
      window.requestClose(next);
    });
    window.dispatchEvents(active);
  });
  window.dispatchEvents(view);
  if (frames !== 1 || closes !== 0) { return 3; }
  window.run(view);
  if (frames !== 2 || closes !== 1) { return 4; }
  print(42);
  return 42;
}
