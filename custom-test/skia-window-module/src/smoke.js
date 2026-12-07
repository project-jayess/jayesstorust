import * as window from "jayess:window";
import { print } from "jayess:console";
import { scene } from "./scene.js";

function main() {
  const view = window.create({ height: 180, title: "Jayess Skia | smoke test", width: 320, frame: true });
  window.setTitle(view, "Jayess Skia | first frame");
  window.frame(view, true);
  window.present(view, scene());
  window.show(view);
  var seen = false;
  for (var attempt = 0; attempt < 60 && !seen; attempt++) {
    const event = window.waitEvent(view, 100);
    seen = event?.type === "presented";
  }
  const valid = window.width(view) > 0 && window.height(view) > 0 && window.scaleFactor(view) > 0;
  window.hide(view);
  window.requestClose(view);
  window.requestClose(view);
  window.close(view);
  var closes = 0;
  var event = window.pollEvent(view);
  while (event !== null) {
    if (event?.type === "close") { closes++; }
    event = window.pollEvent(view);
  }
  if (seen && valid && window.shouldClose(view) && closes === 1) {
    print(42);
    return 42;
  }
  return 1;
}
