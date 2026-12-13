import * as canvas from "jayess:canvas";
import * as window from "jayess:window";

export function dispatchScaled(surface, { event, view }) {
  const { x = null, y = null } = event;
  if (x !== null && y !== null) {
    return canvas.dispatchEvent(surface, { ...event,
      x: x * canvas.width(surface) / window.width(view),
      y: y * canvas.height(surface) / window.height(view) });
  }
  return canvas.dispatchEvent(surface, event);
}

export function verifyScaledEntry(surface, { view, state }) {
  const x = 25 * window.width(view) / canvas.width(surface);
  const y = 77 * window.height(view) / canvas.height(surface);
  dispatchScaled(surface, { view, event: { type: "mouseDown", x, y, button: "left" } });
  dispatchScaled(surface, { view, event: { type: "mouseUp", x, y, button: "left" } });
  canvas.dispatchEvent(surface, { type: "textInput", text: "ST" });
  if (state.city !== "ST" || canvas.focusedElement(surface) !== "city"
      || canvas.elementBounds(surface, "city--options") === null) {
    throw "Scaled pointer input missed the themed editor or its suggestions";
  }
}
