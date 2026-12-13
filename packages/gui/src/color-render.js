import { mutable, pop, push, snapshot } from "jayess:array";
import { patchScene } from "jayess:canvas";
import { colorId, colorLane, wheelPoint } from "./color-layout.js";
import { cssColor, hsvColor } from "./color-model.js";
import { hexText, hslText, rgbaText } from "./color-format.js";

export function refreshColor(surface, { control }) {
  const { state, board, geometry, showAlpha, popover, id, visuals } = control;
  const changes = mutable([{ id: "", name: "", value: "" }]);
  pop(changes);
  for (const part of ["palette", "spectrum", "wheel", "channels"]) {
    const active = state.variant === part;
    push(changes, { id: colorId(board, part), name: "visible", value: active ? "true" : "false" });
    const tab = colorId(board, `tab-${part}`);
    push(changes, { id: tab, name: "fill", value: active ? visuals.activeFill : visuals.tabFill });
    push(changes, { id: tab, name: "font-color", value: active ? visuals.activeText : visuals.textColor });
  }
  push(changes, { id: colorId(board, "draft"), name: "fill", value: cssColor(state.color) });
  push(changes, { id: colorId(board, "current"), name: "fill", value: cssColor(state.committed) });
  if (popover) { push(changes, { id: colorId(id, "swatch"), name: "fill", value: cssColor(state.committed) }); }
  const format = { color: state.color, showAlpha };
  push(changes, { id: colorId(board, "hex"), name: "text", value: hexText(format) });
  push(changes, { id: colorId(board, "rgba"), name: "text", value: rgbaText(format) });
  push(changes, { id: colorId(board, "hsl"), name: "text", value: hslText({ hsv: state.hsv }) });
  for (const name of ["hue", "saturation", "value", "opacity"]) {
    const lane = colorLane({ control, name });
    push(changes, { id: colorId(board, `lane-${name}`), name: "visible", value: lane.visible ? "true" : "false" });
    push(changes, { id: colorId(board, name), name: "fill-gradient", value: lane.gradient });
    const travel = geometry.content - geometry.laneX - geometry.thumb;
    push(changes, { id: colorId(board, `thumb-${name}`), name: "x", value: `${geometry.laneX + lane.ratio * travel}` });
  }
  const { hsv } = state;
  const primary = cssColor(hsvColor({ hue: hsv.hue, saturation: 1, value: 1 }, 1));
  push(changes, { id: colorId(board, "plane"), name: "fill-gradient", value: `horizontal;#fff;${primary}` });
  const halfThumb = geometry.thumb / 2;
  push(changes, { id: colorId(board, "plane-thumb"), name: "x", value: `${hsv.saturation * geometry.content - halfThumb}` });
  push(changes, { id: colorId(board, "plane-thumb"), name: "y", value: `${(1 - hsv.value) * geometry.areaHeight - halfThumb}` });
  const point = wheelPoint({ hue: hsv.hue, geometry });
  push(changes, { id: colorId(board, "wheel-thumb"), name: "x", value: `${point.x - halfThumb}` });
  push(changes, { id: colorId(board, "wheel-thumb"), name: "y", value: `${point.y - halfThumb}` });
  patchScene(surface, snapshot(changes));
}
