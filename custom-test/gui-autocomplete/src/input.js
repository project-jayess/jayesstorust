import { dispatchEvent, elementBounds } from "jayess:canvas";

export function click(surface, x, y) {
  dispatchEvent(surface, { type: "mouseDown", x, y, button: "left" });
  dispatchEvent(surface, { type: "mouseUp", x, y, button: "left" });
}

export function key(surface, key) {
  dispatchEvent(surface, { type: "keyDown", key });
  dispatchEvent(surface, { type: "keyUp", key });
}

export function text(surface, text, replace = false) {
  if (replace) { dispatchEvent(surface, { type: "keyDown", key: "a", ctrlKey: true }); }
  dispatchEvent(surface, { type: "textInput", text });
}

export function clickOption(surface, { id }) {
  const option = elementBounds(surface, id);
  if (option === null) { throw "option has no bounds"; }
  click(surface, option.x + 12, option.y + option.height / 2);
}
