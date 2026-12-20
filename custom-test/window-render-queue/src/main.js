import * as window from "jayess:window";
import { fromArray, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const view = window.create({ title: "Jayess deferred rendering", width: 200, height: 100 });
  const first = fromArray([170, 51, 68, 255]);
  const second = fromArray([34, 102, 85, 255]);
  window.requestRender(view, first, 1, 1);
  window.requestRender(view, second, 1, 1);
  set(second, 2, 180);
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
  print("Deferred RGBA frame presented");
  return 42;
}
