import * as window from "jayess:window";
import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const view = window.create({ title: "Jayess timer dispatch", width: 160, height: 80 });
  var closed = false;
  window.addEventListener(view, "close", (event, active) => {
    if (event.type === "close" && window.shouldClose(active)) { closed = true; }
  });
  const closing = timers.setTimeout((active) => {
    window.requestClose(active);
    return 42;
  }, 1, [view]);
  window.run(view);
  if (!closed || waitSync(closing.done) !== 42) { return 1; }
  print(42);
  return 42;
}
