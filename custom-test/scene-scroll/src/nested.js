import * as canvas from "jayess:canvas";

function wheel(surface, x, y, dx, dy) {
  for (const event of canvas.dispatchEvent(surface, { type: "wheel", x, y, deltaX: dx, deltaY: dy })) {
    if (event.type === "scroll") { return event.targetId; }
  }
  return "";
}

export function checkNestedScroll() {
  const surface = canvas.renderScene(
    '<scene w="88" h="64" background="#fff"><group id="outer" x="4" y="4" w="76" h="55" overflow-y="scroll" overflow-x="hidden"><group id="inner" x="4" y="3" w="60" h="26" overflow-x="auto" overflow-y="hidden"><rectangle id="strip" w="180" h="16" fill="#00f"/><rectangle id="red" x="126" w="30" h="16" fill="#f00"/></group><rectangle id="marker" y="80" w="60" h="20" fill="#0f0"/></group></scene>');
  if (canvas.hitElement(surface, 14, 8)?.id !== "strip") { throw "initial pane hit differs"; }
  if (wheel(surface, 14, 8, 400, 50) !== "inner") { throw "horizontal delta missed inner pane"; }
  if (canvas.hitElement(surface, 14, 8)?.id !== "red" || canvas.getPixel(surface, 14, 8)?.red !== 255) {
    throw "hit testing and painting did not share scroll coordinates";
  }
  if (canvas.hitElement(surface, 69, 8) !== null) { throw "child painted or hit outside its clip"; }
  if (wheel(surface, 14, 8, 400, 50) !== "outer") { throw "wheel did not reach ancestor at the edge"; }
  if (canvas.hitElement(surface, 14, 44)?.id !== "marker") { throw "ancestor offset did not move content"; }
  if (wheel(surface, 71, 40, 0, -500) !== "outer") { throw "outer did not reset"; }
  if (wheel(surface, 14, 8, 0, -500) !== "inner") { throw "horizontal pane dropped vertical-only wheel"; }
  if (canvas.hitElement(surface, 14, 8)?.id !== "strip") { throw "horizontal offset did not reset"; }

  canvas.dispatchEvent(surface, { type: "mouseDown", x: 60, y: 29, button: "left" });
  if (canvas.hitElement(surface, 14, 8)?.id !== "red") { throw "track click missed the end"; }
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 12, y: 29 });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 12, y: 29, button: "left" });
  if (canvas.hitElement(surface, 14, 8)?.id !== "strip") { throw "thumb drag did not clamp"; }
}
