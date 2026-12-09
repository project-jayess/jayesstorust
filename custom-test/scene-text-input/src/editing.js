import * as canvas from "jayess:canvas";
import { commit, click, key, value } from "./input.js";

export function editing() {
  const surface = canvas.renderScene(
    '<scene w="160" h="70" background="#fff"><text id="editor" w="160" h="70" text-input="true" text-select="0 1" text="A"/></scene>');
  const initial = canvas.getPixel(surface, 0, 1);
  if (initial?.red === 255 || canvas.selectedText(surface) !== null) { throw "persistent highlight missing"; }
  var changes = 0;
  canvas.addEventListener(surface, "textselect", (event, active) => {
    if (event.targetId === "editor" && canvas.selectedText(active) !== null) { changes++; }
  });
  click(surface, 0, 1);
  key(surface, "z");
  if (value(surface) !== "A") { throw "keyDown modified text"; }
  commit(surface, "é");
  commit(surface, "👩‍💻");
  key(surface, "backspace");
  if (value(surface) !== "éA") { throw "delete split a grapheme"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true });
  if (value(surface) !== "é👩‍💻A") { throw "undo did not restore deletion"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true });
  if (value(surface) !== "A") { throw "typing did not undo as a group"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true, shiftKey: true });
  if (value(surface) !== "é👩‍💻A") { throw "redo did not restore typing"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "a", metaKey: true });
  if (canvas.selectedText(surface) !== "é👩‍💻A" || changes !== 1) { throw "select all did not notify"; }
  commit(surface, "a  b\r\nc\rd\n");
  if (canvas.selectedText(surface) !== null || value(surface) !== "a  b\nc\nd\n") {
    throw "committed newlines or spaces changed";
  }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true, shiftKey: true });
  if (value(surface) !== "a  b\nc\nd\n") { throw "a new edit did not discard redo"; }
  canvas.dispatchEvent(surface, { type: "blur" });
  const final = canvas.getPixel(surface, 0, 1);
  if (final?.red === 255 || canvas.selectedText(surface) !== null) { throw "blur cleared the persistent selection"; }
}
