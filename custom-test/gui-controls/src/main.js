import * as canvas from "jayess:canvas";
import { get } from "jayess:object";
import { print } from "jayess:console";
import { view } from "./view.js";

function attribute(surface, id, name) {
  const element = canvas.findElement(surface, id);
  return element === null ? null : get(element.attributes, name);
}

function key(surface, name) {
  canvas.dispatchEvent(surface, { type: "keyDown", key: name });
  canvas.dispatchEvent(surface, { type: "keyUp", key: name });
}

function click(surface, x, y) {
  canvas.dispatchEvent(surface, { type: "mouseDown", x, y, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseUp", x, y, button: "left" });
}

function checkScrollbar(surface, state) {
  var scrolled = false;
  for (const event of canvas.dispatchEvent(surface, { type: "wheel", x: 155, y: 40, deltaY: 250 })) {
    if (event.type === "scroll" && event.targetId === "pane") { scrolled = true; }
  }
  if (!scrolled) { throw "wheel did not reach the scroll area"; }
  click(surface, 172, 1);
  if (canvas.hitElement(surface, 20, 6)?.id !== "action") { throw "track click did not reset the viewport"; }
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 172, y: 8, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 172, y: 75 });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 172, y: 75, button: "left" });
  if (canvas.hitElement(surface, 20, 6)?.id === "action") { throw "thumb drag did not scroll the controls"; }
  if (state.changes !== 3 || state.clicks !== 1) { throw "scrollbar gestures activated a control"; }
}

function main() {
  const state = { clicks: 0, checked: false, changes: 0 };
  const surface = canvas.renderScene(view(state));
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 40, y: 10 });
  if (attribute(surface, "action", "fill") !== "#750") { throw "hover style did not update"; }
  key(surface, "tab");
  if (attribute(surface, "action", "outline") !== "#e49625") { throw "button did not receive focus"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "space" });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "space" });
  if (state.clicks !== 0 || attribute(surface, "action", "fill") !== "#193d64") { throw "press state differs"; }
  canvas.dispatchEvent(surface, { type: "keyUp", key: "space" });
  if (state.clicks !== 1) { throw "repeated key activated the button"; }

  key(surface, "tab");
  key(surface, "enter");
  if (!state.checked || state.changes !== 1 || state.clicks !== 1) { throw "Tab did not skip the disabled button"; }
  click(surface, 74, 57);
  if (state.checked || state.changes !== 2) { throw "clicking the checkbox label did not toggle it"; }
  click(surface, 30, 36);
  if (state.clicks !== 1) { throw "the disabled button activated"; }

  click(surface, 74, 57);
  key(surface, "tab");
  canvas.dispatchEvent(surface, { type: "textInput", text: "!" });
  if (attribute(surface, "editor", "text") !== "!Notes") { throw "Tab did not reach the editor"; }
  checkScrollbar(surface, state);
  print("Button, checkbox, keyboard focus, and scroll area passed.");
  return 42;
}
