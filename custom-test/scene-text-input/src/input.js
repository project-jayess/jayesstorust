import { dispatchEvent, findElement } from "jayess:canvas";
import { get } from "jayess:object";

export function click(surface, x, y) {
  dispatchEvent(surface, { type: "mouseDown", x, y, button: "left" });
  dispatchEvent(surface, { type: "mouseUp", x, y, button: "left" });
}

export function key(surface, key) {
  dispatchEvent(surface, { type: "keyDown", key });
}

export function commit(surface, text) {
  dispatchEvent(surface, { type: "textInput", text });
}

export function value(surface) {
  const element = findElement(surface, "editor");
  if (element === null) { throw "missing editor"; }
  return get(element.attributes, "text");
}
