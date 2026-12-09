import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { print } from "jayess:console";
import { argv } from "jayess:process";

function mode() {
  for (const arg of argv()) {
    if (arg === "--smoke" || arg === "--host-smoke") { return arg; }
  }
  return "";
}

function inCanvas(surface, view, event) {
  const x = event.x;
  const y = event.y;
  if (x !== null && y !== null) {
    return canvas.dispatchEvent(surface, { ...event,
      x: x * 450 / window.width(view), y: y * 220 / window.height(view) });
  }
  return canvas.dispatchEvent(surface, event);
}

function main() {
  const surface = canvas.renderScene(
    '<scene w="450" h="220" background="#f2f4f7"><text x="20" y="10" w="410" h="60" font-size="17">Type in the box, use arrows, drag to select, or scroll. Undo with Ctrl+Z.</text><rectangle id="editor" x="20" y="74" w="410" h="126" padding="10" fill="#fff" font-color="#142435" text-align-x="left" text-align-y="top" text-input="true" text-select="0 5" overflow-y="auto" text="Jayess native text.&#10;Try typing Unicode.&#10;Move the caret across wrapped lines.&#10;Scroll with the wheel or scrollbar.&#10;Add more words to see the caret follow through the box.&#10;This is the final line."/></scene>');
  const view = window.create({ title: "Jayess text input", width: 450, height: 220 });
  const test = mode();
  var typed = false;
  var moved = false;
  var scrolled = false;
  var complete = false;
  window.show(view);
  window.requestRender(view, surface);
  var attempts = 0;
  while (!window.shouldClose(view)) {
    const event = window.waitEvent(view, 30);
    if (event !== null) {
      const emitted = inCanvas(surface, view, event);
      if (emitted) { window.requestRender(view, surface); }
      for (const sceneEvent of emitted) {
        if (event.type === "textInput" && sceneEvent.type === "textinput") { typed = true; }
        if (event.key === "down" && sceneEvent.type === "textcursor") { moved = true; }
        if (event.type === "wheel" && sceneEvent.type === "scroll") { scrolled = true; }
      }
    }
    if (canvas.tickTextCursor(surface)) { window.requestRender(view, surface); }
    if (event?.type === "presented" && (test === "--smoke" || (test === "--host-smoke" && typed && moved && scrolled))) {
      complete = true;
      window.requestClose(view);
    }
    attempts++;
    if (test !== "" && attempts > 250) {
      throw `window input or presentation timed out (typed=${typed}, moved=${moved}, scrolled=${scrolled})`;
    }
  }
  window.close(view);
  if (test !== "" && !complete) { throw "window closed before the probe completed"; }
  print(42);
  return 42;
}
