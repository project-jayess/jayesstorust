import { renderScene, textValue } from "jayess:canvas";
import * as window from "jayess:window";
import { argv } from "jayess:process";
import { Clock } from "@jayess/gui/clock";

function main() {
  var smoke = false;
  for (const arg of argv()) { if (arg === "--smoke") { smoke = true; } }
  const surface = renderScene(<scene w="372" h="132" background="#edf2f7">
    <text x="14" y="12" w="338" h="20">Auckland now</text>
    <Clock id="now" timeZone="Pacific/Auckland" x={14} y={33} w={338} showDate={true}/>
    <text x="14" y="72" w="338" h="20">New York in two hours</text>
    <Clock id="future" timeZone="America/New_York" offset={{ hours: 2 }} x={14} y={93} w={338} showDate={true}/>
  </scene>);
  const first = textValue(surface, "now");
  const view = window.create({ title: "Jayess clocks", width: 372, height: 132 });
  window.show(view);
  window.requestRender(view, surface);
  const mirror = smoke ? window.create({ title: "Jayess clock mirror", width: 372, height: 132 }) : null;
  if (mirror !== null) {
    window.show(mirror);
    window.requestRender(mirror, surface);
  }
  var attempts = 0;
  while (!window.shouldClose(view)) {
    if (smoke && attempts === 120) { throw "the clock did not update and present a new frame"; }
    attempts = attempts + 1;
    const event = window.waitEvent(view, 50);
    if (smoke && event?.type === "presented" && textValue(surface, "now") !== first
        && window.presentationStats(view).frames >= 2
        && (mirror === null || window.presentationStats(mirror).frames >= 2)) {
      window.requestClose(view);
    }
  }
  window.close(view);
  if (mirror !== null) { window.close(mirror); }
  return 42;
}
