import { cos, sin } from "jayess:math";
import { rgba } from "jayess:color";
import { cssColor, hsvColor } from "./color-model.js";

export function colorId(board, part = "") {
  return `${board}--${part}`;
}

export function layoutColor(width = 340) {
  return { width, content: width - 16, areaY: 67, areaHeight: 132, laneY: 207,
    laneX: 64, laneHeight: 23, thumb: 10, actionsY: 285, height: 320 };
}

export function wheelPoint({ hue, geometry }) {
  const angle = hue * 0.017453292519943295;
  const radius = geometry.areaHeight / 2;
  return { x: geometry.content / 2 + cos(angle) * radius * 0.83,
    y: radius + sin(angle) * radius * 0.83 };
}

export const sweepColors = "#f00;#ff0;#0f0;#0ff;#00f;#f0f;#f00";

export function colorLane({ control, name }) {
  const { color, hsv, variant } = control.state;
  if (name === "hue") {
    return { ratio: hsv.hue / 360, visible: variant === "spectrum", gradient: `horizontal;${sweepColors}` };
  }
  if (name === "saturation") {
    return { ratio: hsv.saturation, visible: variant === "wheel",
      gradient: `horizontal;${cssColor(hsvColor({ ...hsv, saturation: 0 }, 1))};${cssColor(hsvColor({ ...hsv, saturation: 1 }, 1))}` };
  }
  if (name === "value") {
    return { ratio: hsv.value, visible: variant === "wheel",
      gradient: `horizontal;#000;${cssColor(hsvColor({ ...hsv, value: 1 }, 1))}` };
  }
  return { ratio: color.alpha, visible: control.showAlpha,
    gradient: `horizontal;${cssColor(rgba(color.red, color.green, color.blue, 0))};${cssColor(rgba(color.red, color.green, color.blue, 1))}` };
}
