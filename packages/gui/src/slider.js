import { elementBounds, setAttribute, setAttributes } from "jayess:canvas";
import { min } from "jayess:math";
import { isFinite } from "jayess:number";
import { sliderRange, snap, stepValue } from "./slider-range.js";
import { controlStyle } from "./control-style.js";

function colors({ track = "#d6e0eb", thumb = "#245488", disabledThumb = "#667080",
  outline = "#8da1b6", focusOutline = "#e49625", thumbSize = 18,
  cornerRadius = 5, outlineWidth = 1, focusWidth = 1 }) {
  return { track, thumb, disabledThumb, outline, focusOutline, thumbSize, cornerRadius, outlineWidth, focusWidth };
}

function geometry(givenW, givenH, thumbSize, orientation = "horizontal") {
  if (orientation !== "horizontal" && orientation !== "vertical") { throw "Unknown slider orientation"; }
  const vertical = orientation === "vertical";
  const w = givenW === 0 ? (vertical ? 22 : 144) : givenW;
  const h = givenH === 0 ? (vertical ? 144 : 22) : givenH;
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) { throw "Slider dimensions must be finite and positive"; }
  if (!isFinite(thumbSize) || thumbSize <= 0) { throw "Slider thumbSize must be finite and positive"; }
  const length = vertical ? h : w;
  const size = min(w, h, length / 2, thumbSize);
  return { vertical, w, h, size, travel: length - size };
}

function position({ vertical, w, h, size, travel }, { lower, upper }, value) {
  const fraction = (value - lower) / (upper - lower);
  return {
    x: vertical ? (w - size) / 2 : fraction * travel,
    y: vertical ? (1 - fraction) * travel : (h - size) / 2,
  };
}

function pointerValue(surface, id, x, y, { vertical, size, travel }, range, value) {
  const bounds = elementBounds(surface, id);
  if (bounds === null || x === null || y === null) { return value; }
  const delta = vertical ? bounds.y + bounds.height - y : x - bounds.x;
  return snap(range, range.lower + (range.upper - range.lower) * (delta - size / 2) / travel);
}

function update(surface, id, layout, range, { state, change }, value) {
  if (value === state.value) { return; }
  state.value = value;
  const point = position(layout, range, value);
  setAttributes(surface, id, { x: `${point.x}`, y: `${point.y}` });
  change(value);
}

export function Slider({ id = "", x = 0, y = 0, w = 0, h = 0, orientation = "horizontal",
  min = 0, max = 100, step = 1, value = 0, disabled = false, onChange = (value = 0) => null,
  theme = {}, style = {} }) {
  const visuals = colors(controlStyle({ theme, style }));
  const layout = geometry(w, h, visuals.thumbSize, orientation);
  const range = sliderRange(min, max, step);
  const knob = `${id}--thumb`;
  const state = { value: snap(range, value) };
  const input = { state, change: onChange };
  const point = position(layout, range, state.value);
  return (<group x={x} y={y} w={layout.w} h={layout.h}>
    <rectangle id={id} w={layout.w} h={layout.h} corners={visuals.cornerRadius} fill={visuals.track}
      outline={visuals.outline} outline-thickness={visuals.outlineWidth}
      pointer-events="bounding-box" focusable={true} disabled={disabled}
      onPress={(event, surface) => {
        if (!disabled && event.button === "left") {
          update(surface, knob, layout, range, input,
            pointerValue(surface, id, event.x, event.y, layout, range, state.value));
        }
      }}
      onDrag={(event, surface) => {
        update(surface, knob, layout, range, input,
          pointerValue(surface, id, event.x, event.y, layout, range, state.value));
      }}
      onKeyDown={(event, surface) => {
        update(surface, knob, layout, range, input, stepValue(range, state.value, event.key ?? ""));
      }}
      onFocus={(event, surface) => {
        setAttributes(surface, id, { outline: visuals.focusOutline, "outline-thickness": `${visuals.focusWidth}` });
      }}
      onBlur={(event, surface) => {
        setAttributes(surface, id, { outline: visuals.outline, "outline-thickness": `${visuals.outlineWidth}` });
      }}/>
    <ellipse id={knob} x={point.x} y={point.y} w={layout.size} h={layout.size}
      fill={disabled ? visuals.disabledThumb : visuals.thumb} pointer-events="none"/>
  </group>);
}
