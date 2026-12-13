import * as canvas from "jayess:canvas";
import { get } from "jayess:object";
import { waitSync } from "jayess:async";
import { sleep } from "jayess:timers";
import { Button } from "@jayess/gui";

function fill(surface) {
  const element = canvas.findElement(surface, "animated");
  return element === null ? null : get(element.attributes, "fill");
}

function main() {
  const surface = canvas.renderScene(<scene w="120" h="48">
    <Button id="animated" w={96} h={36} label="Animate"
      style={{ fill: "#000", hoverFill: "#fff", pressedFill: "#b00", transitionMs: 480 }}/>
  </scene>);
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 12, y: 12 });
  if (fill(surface) !== "#000") { throw "hover jumped to its target"; }
  waitSync(sleep(70));
  if (!canvas.tickSceneFrames(surface) || fill(surface) === "#000" || fill(surface) === "#fff") {
    throw "hover did not interpolate";
  }
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 12, y: 12, button: "left" });
  if (fill(surface) === "#b00" || fill(surface) === "#000") { throw "press interrupted from the wrong color"; }
  waitSync(sleep(510));
  if (!canvas.tickSceneFrames(surface) || fill(surface) !== "#b00") { throw "press did not settle"; }
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 12, y: 12, button: "left" });
  canvas.drawScene(surface, canvas.parseScene(<scene w="120" h="48"><rectangle id="animated" w="96" h="36" fill="#123"/></scene>));
  waitSync(sleep(30));
  if (canvas.tickSceneFrames(surface) || fill(surface) !== "#123") { throw "removed control repainted"; }
  return 42;
}
