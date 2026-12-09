import * as canvas from "jayess:canvas";
import { createFont, registerFont } from "jayess:font";
import { click, commit, key, value } from "./input.js";

export function geometry() {
  const face = createFont("editing-grid", { A: ["1"], B: ["1"] },
    { charWidth: 1, charHeight: 1, advance: 4, baseline: 1, lineHeight: 6 });
  registerFont(face);
  const surface = canvas.renderScene(
    '<scene w="32" h="26" background="#fff"><text id="editor" x="2" y="2" w="20" h="24" text-input="true" font-family="editing-grid" text="AAAA A AAAA"/></scene>');
  click(surface, 14, 2);
  key(surface, "down");
  key(surface, "down");
  commit(surface, "B");
  if (value(surface) !== "AAAA A AAABA") { throw "vertical caret lost its horizontal position"; }
  canvas.setAttributes(surface, "editor", { w: "24", text: "AA  AA" });
  const space = canvas.getPixel(surface, 14, 2);
  const glyph = canvas.getPixel(surface, 18, 2);
  if (space?.red !== 255 || glyph?.red !== 0) { throw "wrapping collapsed an interior space"; }
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 2, y: 2, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 6, y: 2 });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 6, y: 2, button: "left" });
  if (canvas.selectedText(surface) !== "A") { throw "drag selection missed its grapheme"; }
}
