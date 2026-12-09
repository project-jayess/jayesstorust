import * as canvas from "jayess:canvas";
import { createFont, registerFont } from "jayess:font";
import { get } from "jayess:object";

export function checkCaretFollow() {
  registerFont(createFont("scroll-grid", { A: ["1"], B: ["1"] },
    { charWidth: 1, charHeight: 1, advance: 4, baseline: 1, lineHeight: 6 }));
  const surface = canvas.renderScene(
    '<scene w="34" h="34" background="#fff"><text id="edit" x="2" y="2" w="28" h="23" text-input="true" text-wrap="nowrap" overflow="auto" font-family="scroll-grid" /></scene>');
  canvas.setAttribute(surface, "edit", "text", "A\nA\nA\nA\nBBBBBBBBBB");
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 2, y: 2, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 2, y: 2, button: "left" });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "a", ctrlKey: true });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "right" });
  const pixel = canvas.getPixel(surface, 21, 16);
  if (pixel?.red !== 0) { throw "caret is outside the reduced scroll viewport"; }
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 21, y: 16, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 21, y: 16, button: "left" });
  canvas.dispatchEvent(surface, { type: "textInput", text: "!" });
  const element = canvas.findElement(surface, "edit");
  if (element === null || get(element.attributes, "text") !== "A\nA\nA\nA\nBBBBBBBBBB!") {
    throw "caret hit test did not account for scrolling";
  }
}
