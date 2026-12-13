import * as canvas from "jayess:canvas";
import { get } from "jayess:object";
import { waitSync } from "jayess:async";
import { sleep } from "jayess:timers";
import { print } from "jayess:console";

export function click(surface, id) {
  const bounds = canvas.elementBounds(surface, id);
  if (bounds === null) { throw `Expected visible element ${id}`; }
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  canvas.dispatchEvent(surface, { type: "mouseDown", x, y, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseUp", x, y, button: "left" });
}

export function key(surface, key) {
  canvas.dispatchEvent(surface, { type: "keyDown", key });
  canvas.dispatchEvent(surface, { type: "keyUp", key });
}

export function attribute(surface, id, name) {
  const element = canvas.findElement(surface, id);
  return element === null ? null : get(element.attributes, name);
}

function motion(surface) {
  const button = canvas.elementBounds(surface, "animated-button");
  if (button === null) { throw "Animated button is missing"; }
  const initial = attribute(surface, "animated-button", "fill");
  canvas.dispatchEvent(surface, { type: "mouseMove", x: button.x + 10, y: button.y + 10 });
  waitSync(sleep(65));
  canvas.tickSceneFrames(surface);
  const blended = attribute(surface, "animated-button", "fill");
  if (blended === initial || blended === "#148781") { throw "Button hover did not interpolate"; }
  const start = attribute(surface, "motion-dot", "x");
  click(surface, "motion-pad");
  waitSync(sleep(55));
  canvas.tickSceneFrames(surface);
  if (attribute(surface, "motion-dot", "x") === start) { throw "Click did not advance the motion dot"; }
}

function editors(surface, state) {
  click(surface, "search-field");
  canvas.dispatchEvent(surface, { type: "textInput", text: "St" });
  if (state.query !== "St" || canvas.elementBounds(surface, "search-field--options") === null) {
    throw "Search input did not open autocomplete";
  }
  key(surface, "escape");
  click(surface, "password-field");
  canvas.dispatchEvent(surface, { type: "textInput", text: "z👩‍💻é" });
  key(surface, "backspace");
  canvas.dispatchEvent(surface, { type: "keyDown", key: "a", ctrlKey: true });
  if (canvas.textValue(surface, "password-field") !== "z👩‍💻"
      || canvas.selectedText(surface) !== null) { throw "Password editor exposed or split its text"; }
  key(surface, "enter");
  click(surface, "editable-notes");
  canvas.dispatchEvent(surface, { type: "textInput", text: "New line\n" });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true });
}

export function smokeControls({ surface, state }) {
  motion(surface);
  click(surface, "animated-button");
  click(surface, "disabled-button");
  click(surface, "enabled-checkbox");
  if (state.clicks !== 1 || !state.checked) { throw "Activation or disabled state failed"; }
  click(surface, "quality-select");
  key(surface, "down");
  key(surface, "enter");
  if (state.quality !== "high") { throw "Select did not commit the keyboard highlight"; }
  editors(surface, state);
  click(surface, "horizontal-slider");
  key(surface, "end");
  if (state.level !== 100) { throw "Horizontal slider did not reach its endpoint"; }
  click(surface, "vertical-slider");
  key(surface, "end");
  if (state.note !== "Vertical slider 10") { throw "Vertical slider did not reach its endpoint"; }
  const pane = canvas.elementBounds(surface, "outer-scroll");
  if (pane === null) { throw "Scroll viewport is missing"; }
  const events = canvas.dispatchEvent(surface, { type: "wheel", x: pane.x + 390, y: pane.y + 80, deltaX: 75, deltaY: 100 });
  var scrolled = false;
  for (const event of events) {
    if (event.type === "scroll" && event.targetId === "outer-scroll") { scrolled = true; }
  }
  if (!scrolled) { throw "Outer viewport did not scroll"; }
  print("Controls, pointer motion, keyboard, password masking, scroll, and sliders passed");
}
