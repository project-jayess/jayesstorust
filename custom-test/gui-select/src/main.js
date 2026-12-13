import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { selectScene } from "./view.js";

function click(surface, x, y) {
  canvas.dispatchEvent(surface, { type: "mouseDown", button: "left", x, y });
  canvas.dispatchEvent(surface, { type: "mouseUp", button: "left", x, y });
}

function key(surface, name) {
  canvas.dispatchEvent(surface, { type: "keyDown", key: name });
  canvas.dispatchEvent(surface, { type: "keyUp", key: name });
}

function main() {
  const state = { value: "", count: 0 };
  const surface = canvas.renderScene(selectScene(state));
  const popup = "level--options";
  if (canvas.textValue(surface, "level") !== "First & foremost  ▾") { throw "option label was not decoded"; }
  click(surface, 160, 12);
  if (canvas.elementBounds(surface, "disabled--options") !== null) { throw "disabled select opened"; }
  canvas.dispatchEvent(surface, { type: "wheel", x: 12, y: 32, deltaY: 90 });
  click(surface, 16, 34);
  if (canvas.elementBounds(surface, popup)?.y !== 48) { throw "popup lost its scrolled anchor"; }
  if (canvas.hitElement(surface, 92, 98)?.id !== "level--options-2") { throw "popup painted behind a later sibling"; }
  canvas.dispatchEvent(surface, { type: "wheel", x: 12, y: 28, deltaY: 10 });
  if (canvas.elementBounds(surface, popup)?.y !== 38) { throw "popup did not follow the moving anchor"; }
  click(surface, 18, 68);
  if (state.count !== 0 || canvas.elementBounds(surface, popup) === null) { throw "disabled option was committed"; }
  key(surface, "down");
  key(surface, "enter");
  if (state.value !== "c" || state.count !== 1) { throw "keyboard did not skip the disabled option"; }

  click(surface, 16, 22);
  key(surface, "end");
  if (canvas.hitElement(surface, 88, 94)?.id !== "level--options-5") { throw "highlight did not scroll into view"; }
  click(surface, 88, 94);
  if (state.value !== "f" || state.count !== 2) { throw "pointer did not choose the highlighted item"; }
  click(surface, 16, 22);
  key(surface, "escape");
  if (canvas.elementBounds(surface, popup) !== null) { throw "Escape did not dismiss the popup"; }
  click(surface, 16, 22);
  click(surface, 210, 120);
  if (canvas.elementBounds(surface, popup) !== null || state.count !== 2) { throw "outside click did not dismiss"; }
  print("Select value, keyboard navigation, disabled options, and anchored scrolling passed.");
  return 42;
}
