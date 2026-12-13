import { setAttribute } from "jayess:canvas";
import { rgba } from "jayess:color";
import { isFinite } from "jayess:number";
import { colorId, layoutColor } from "./color-layout.js";
import { toHsv } from "./color-model.js";
import { ColorPanel } from "./color-panel.js";
import { pickerStyle } from "./color-style.js";
import { ColorSwatch } from "./color-swatch.js";
import { paletteEntries } from "./color-palette.js";
import { blurPicker, finishPicker, keyPicker, showPicker } from "./color-state.js";
import { controlStyle } from "./control-style.js";

export function ColorPicker({
  id = "", variant = "spectrum", presentation = "inline", showAlpha = true,
  value = { red: 49, green: 113, blue: 161, alpha: 1 }, label = "Choose color",
  onChange = (color = { red: 0, green: 0, blue: 0, alpha: 1 }) => null,
  palette = [{ label: "Slate", color: "#28465c" }, { label: "Teal", color: "#287c77" },
    { label: "Blue", color: "#347bbe" }, { label: "Violet", color: "#70539c" },
    { label: "Coral", color: "#e88675" }, { label: "Gold", color: "#e6b15d" },
    { label: "Sage", color: "#95ad90" }, { label: "Cloud", color: "#e4ecf5" }],
  x = 0, y = 0, w = 340, h = 34, theme = {}, style = {},
}) {
  if (variant !== "palette" && variant !== "spectrum" && variant !== "wheel" && variant !== "channels") {
    throw "Unknown ColorPicker variant";
  }
  if (presentation !== "inline" && presentation !== "popover") { throw "Unknown ColorPicker presentation"; }
  if (!isFinite(w) || w < 240 || !isFinite(h) || h <= 8) { throw "Invalid ColorPicker dimensions"; }
  const geometry = layoutColor(w);
  const color = rgba(value.red, value.green, value.blue, value.alpha);
  const hsv = toHsv(color, 0);
  const popover = presentation === "popover";
  const board = colorId(id, "colors");
  const visuals = pickerStyle(controlStyle({ theme, style }));
  const state = { variant, color, hsv, committed: color, savedHsv: hsv, open: !popover };
  const control = { id, board, state, visuals, geometry, showAlpha, popover, change: onChange,
    palette: paletteEntries({ palette }) };
  const panel = <ColorPanel control={control}/>;
  if (popover) {
    return <group x={x} y={y} w={w} h={h}>
      <rectangle id={id} w={w} h={h} focusable={true} fill={visuals.fill} outline={visuals.outline}
        corners={visuals.cornerRadius} font-color={visuals.textColor}
        font-family={visuals.fontFamily} font-size={visuals.fontSize}
        onClick={(event, surface) => {
          if (state.open) { finishPicker(surface, { control, apply: false, restoreFocus: true }); }
          else { showPicker(surface, { control }); }
        }}
        onKeyDown={(event, surface) => { keyPicker(surface, { control, key: event.key }); }}
        onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
        onBlur={(event, surface) => {
          setAttribute(surface, id, "outline", visuals.outline);
          blurPicker(surface, { control });
        }}>{label}</rectangle>
      <ColorSwatch id={colorId(id, "swatch")} x={8} y={4} w={32} h={h - 8} color={color} visuals={visuals}/>
      <group id={board} position="fixed" anchor={id} w={w} h={geometry.height} visible={false}>{panel}</group>
    </group>;
  }
  return <group id={id} x={x} y={y} w={w} h={geometry.height}>{panel}</group>;
}
