import { elementBounds } from "jayess:canvas";
import { atan2, max, min, sqrt } from "jayess:math";
import { changeHsv, changeOpacity, keyPicker } from "./color-state.js";
import { colorId, colorLane } from "./color-layout.js";
import { hueAngle } from "./color-model.js";
import { sliderRange, snap, stepValue } from "./slider-range.js";

function unit(value = 0) { return min(1, max(0, value)); }

export function planePointer(surface, { control, event }) {
  const bounds = elementBounds(surface, colorId(control.board, "plane"));
  const { x, y } = event;
  if (bounds === null || x === null || y === null) { return; }
  const saturation = unit((x - bounds.x) / bounds.width);
  const value = 1 - unit((y - bounds.y) / bounds.height);
  changeHsv(surface, { control, hsv: { ...control.state.hsv, saturation, value } });
}

export function wheelPointer(surface, { control, event, dragging }) {
  const bounds = elementBounds(surface, colorId(control.board, "wheel-area"));
  const { x, y } = event;
  if (bounds === null || x === null || y === null) { return; }
  const radius = bounds.width / 2;
  const dx = x - bounds.x - radius;
  const dy = y - bounds.y - radius;
  const distance = sqrt(dx * dx + dy * dy) ?? 0;
  if (distance === 0 || (!dragging && (distance < 0.66 * radius || distance > radius))) { return; }
  const hue = hueAngle(atan2(dy, dx) * 57.29577951308232);
  changeHsv(surface, { control, hsv: { ...control.state.hsv, hue } });
}

export function surfaceKey(surface, { control, key, wheel }) {
  if (key === "escape") { keyPicker(surface, { control, key }); return; }
  const hsv = control.state.hsv;
  if (key !== "left" && key !== "right" && key !== "up" && key !== "down") { return; }
  if (wheel) {
    const hue = hueAngle(hsv.hue + (key === "left" || key === "down" ? -1 : 1));
    changeHsv(surface, { control, hsv: { ...hsv, hue } });
  } else {
    const saturation = unit(hsv.saturation + (key === "left" ? -0.01 : key === "right" ? 0.01 : 0));
    const value = unit(hsv.value + (key === "down" ? -0.01 : key === "up" ? 0.01 : 0));
    changeHsv(surface, { control, hsv: { ...hsv, saturation, value } });
  }
}

function setLane(surface, { control, name, value }) {
  const hsv = control.state.hsv;
  if (name === "opacity") { changeOpacity(surface, { control, alpha: value }); }
  else if (name === "hue") { changeHsv(surface, { control, hsv: { ...hsv, hue: value } }); }
  else if (name === "saturation") { changeHsv(surface, { control, hsv: { ...hsv, saturation: value } }); }
  else { changeHsv(surface, { control, hsv: { ...hsv, value } }); }
}

export function laneInput(surface, { control, name, event }) {
  const high = name === "hue" ? 360 : 1;
  const range = sliderRange(0, high, name === "hue" ? 1 : 0.01);
  const key = event.key;
  if (key === "escape") { keyPicker(surface, { control, key }); return; }
  const current = colorLane({ control, name }).ratio * high;
  var value = current;
  if (key !== null) { value = stepValue(range, current, key); }
  else {
    const bounds = elementBounds(surface, colorId(control.board, name));
    const x = event.x;
    if (bounds !== null && x !== null) {
      const thumb = control.geometry.thumb;
      value = snap(range, (x - bounds.x - thumb / 2) * high / (bounds.width - thumb));
    }
  }
  if (value !== current) { setLane(surface, { control, name, value }); }
}
