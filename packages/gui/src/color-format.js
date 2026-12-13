import { get, length, mutable, pop, push } from "jayess:array";
import { rgba, toHex } from "jayess:color";
import { floor, round } from "jayess:math";
import { isInteger, parseFloat } from "jayess:number";
import { indexOf, slice, split, toLower, trim } from "jayess:string";
import { hslToHsv, hsvColor, toHsl } from "./color-model.js";

function byteHex(value = 0) {
  return `${slice("0123456789abcdef", floor(value / 16), floor(value / 16) + 1)}${slice("0123456789abcdef", value % 16, value % 16 + 1)}`;
}

export function hexText({ color, showAlpha }) {
  const hex = toHex(color);
  return showAlpha && color.alpha < 1 ? `${hex}${byteHex(round(color.alpha * 255))}` : hex;
}

function hexByte(text = "", index = 0, short = false) {
  const digits = "0123456789abcdef";
  const high = indexOf(digits, slice(text, index, index + 1));
  const low = short ? high : indexOf(digits, slice(text, index + 1, index + 2));
  return high < 0 || low < 0 ? -1 : high * 16 + low;
}

function readHex(text = "", alpha = 1, showAlpha = true) {
  if (slice(text, 0, 1) !== "#") { return null; }
  const hex = toLower(slice(text, 1));
  const short = slice(hex, 3) === "" && slice(hex, 2, 3) !== "";
  const long = slice(hex, 6) === "" && slice(hex, 5, 6) !== "";
  const explicit = showAlpha && slice(hex, 8) === "" && slice(hex, 7, 8) !== "";
  if (!short && !long && !explicit) { return null; }
  const step = short ? 1 : 2;
  const red = hexByte(hex, 0, short);
  const green = hexByte(hex, step, short);
  const blue = hexByte(hex, step * 2, short);
  const opacity = explicit ? hexByte(hex, 6, false) / 255 : alpha;
  return red < 0 || green < 0 || blue < 0 || opacity < 0 ? null : rgba(red, green, blue, opacity);
}

export function rgbaText({ color, showAlpha }) {
  const rgb = `${color.red}, ${color.green}, ${color.blue}`;
  return showAlpha ? `${rgb}, ${color.alpha}` : rgb;
}

export function hslText({ hsv }) {
  const hsl = toHsl(hsv);
  return `${round(hsl.hue * 100) / 100}, ${round(hsl.saturation * 10000) / 100}, ${round(hsl.lightness * 10000) / 100}`;
}

export function readColor({ format, value, currentAlpha, currentHue, showAlpha }) {
  if (format === "hex") {
    const color = readHex(trim(value), currentAlpha, showAlpha);
    return color === null ? null : { color, hue: currentHue };
  }
  const values = mutable([0]);
  pop(values);
  for (const field of split(value, ",")) {
    const number = parseFloat(field);
    if (number === null) { return null; }
    push(values, number);
  }
  const first = get(values, 0) ?? -1;
  const second = get(values, 1) ?? -1;
  const third = get(values, 2) ?? -1;
  const alpha = showAlpha && format === "rgba" ? get(values, 3) ?? currentAlpha : currentAlpha;
  const count = length(values);
  if ((count !== 3 && !(count === 4 && format === "rgba" && showAlpha))
      || first < 0 || second < 0 || third < 0 || alpha < 0 || alpha > 1) { return null; }
  if (format === "hsl") {
    if (first > 360 || second > 100 || third > 100) { return null; }
    const hsv = hslToHsv({ hue: first, saturation: second / 100, lightness: third / 100 });
    return { color: hsvColor(hsv, alpha), hue: first };
  }
  if (!isInteger(first) || !isInteger(second) || !isInteger(third) || first > 255 || second > 255 || third > 255) {
    return null;
  }
  return { color: rgba(first, second, third, alpha), hue: currentHue };
}
