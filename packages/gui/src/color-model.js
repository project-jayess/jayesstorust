import { rgba } from "jayess:color";
import { abs, max, min, round } from "jayess:math";

export function equalColor({ red, green, blue, alpha }, other) {
  return red === other.red && green === other.green && blue === other.blue && alpha === other.alpha;
}

export function cssColor({ red, green, blue, alpha }) {
  return `rgba(${red},${green},${blue},${alpha})`;
}

export function hueAngle(value = 0) {
  return (value % 360 + 360) % 360;
}

function channels(sector, chroma, x, offset, alpha) {
  const r = sector < 1 || sector >= 5 ? chroma : sector < 2 || sector >= 4 ? x : 0;
  const g = sector >= 1 && sector < 3 ? chroma : sector < 1 || sector < 4 && sector >= 3 ? x : 0;
  const b = sector >= 3 && sector < 5 ? chroma : sector >= 2 && sector < 3 || sector >= 5 ? x : 0;
  return rgba(round((r + offset) * 255), round((g + offset) * 255), round((b + offset) * 255), alpha);
}

export function hsvColor({ hue, saturation, value }, alpha) {
  const sector = hueAngle(hue) / 60;
  const chroma = value * saturation;
  return channels(sector, chroma, chroma * (1 - abs(sector % 2 - 1)), value - chroma, alpha);
}

export function toHsv({ red, green, blue }, grayHue) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const value = max(r, g, b);
  const chroma = value - min(r, g, b);
  const saturation = value === 0 ? 0 : chroma / value;
  if (chroma === 0) { return { hue: grayHue, saturation, value }; }
  const sector = value === r ? (g - b) / chroma : value === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
  return { hue: hueAngle(sector * 60), saturation, value };
}

export function toHsl({ hue, saturation, value }) {
  const lightness = value * (1 - saturation / 2);
  const amount = lightness <= 0 || lightness >= 1 ? 0 : (value - lightness) / min(lightness, 1 - lightness);
  return { hue, saturation: amount, lightness };
}

export function hslToHsv({ hue, saturation, lightness }) {
  const value = lightness + saturation * min(lightness, 1 - lightness);
  return { hue, saturation: value === 0 ? 0 : min(1, 2 * (1 - lightness / value)), value };
}
