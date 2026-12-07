import * as window from "jayess:window";
import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const view = window.create({ title: "Jayess deferred rendering", width: 200, height: 100 });
  const first = canvas.renderScene(<scene w="200" h="100" background="#a34"/>);
  const second = canvas.renderScene(<scene w="200" h="100" background="#265"/>);
  window.requestRender(view, first);
  window.requestRender(view, second);
  canvas.clear(second, { red: 25, green: 100, blue: 180, alpha: 1 });
  for (const event of window.pollEvents(view)) {
    if (event.type === "presented") { window.close(view); return 1; }
  }
  window.show(view);
  var shown = false;
  for (var attempt = 0; attempt < 60 && !shown; attempt++) {
    const event = window.waitEvent(view, 100);
    shown = event?.type === "presented";
  }
  window.close(view);
  if (!shown) { return 2; }
  print("Deferred Skia frame presented");
  return 42;
}
