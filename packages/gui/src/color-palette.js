import { length, map, mutable, pop, push } from "jayess:array";
import { parse, rgba } from "jayess:color";
import { setAttribute } from "jayess:canvas";
import { floor } from "jayess:math";
import { colorId } from "./color-layout.js";
import { cssColor, toHsv } from "./color-model.js";
import { blurPicker, keyPicker, updateColor } from "./color-state.js";

export function paletteEntries({ palette }) {
  const result = mutable([{ index: 0, label: "", color: parse("#000") }]);
  pop(result);
  for (const swatch of palette) {
    const data = swatch ?? { label: "", color: "#000" };
    push(result, { index: length(result), label: data.label, color: parse(data.color) });
  }
  return result;
}

export function ColorPalette({ control }) {
  const context = control;
  const { board, geometry, palette, state, visuals } = control;
  const width = geometry.content / 4;
  const rows = map(palette, ({ index, label, color }) => {
    const swatch = color;
    const id = colorId(board, `swatch-${index}`);
    const light = swatch.red * 0.213 + swatch.green * 0.715 + swatch.blue * 0.072 > 155;
    return <rectangle id={id} x={index % 4 * width} y={floor(index / 4) * 33}
      w={width - 4} h={29} corners={visuals.cornerRadius}
      fill={cssColor(rgba(swatch.red, swatch.green, swatch.blue, 1))} outline={visuals.outline}
      font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={light ? "#172c42" : "#fff"}
      focusable={true} text-align-x="center" text-align-y="middle"
      onClick={(event, surface) => {
        const picked = rgba(swatch.red, swatch.green, swatch.blue, context.state.color.alpha);
        updateColor(surface, { control: context, color: picked, hsv: toHsv(picked, context.state.hsv.hue) });
      }}
      onKeyDown={(event, surface) => { keyPicker(surface, { control: context, key: event.key }); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => {
        setAttribute(surface, id, "outline", visuals.outline);
        blurPicker(surface, { control: context });
      }}>{label}</rectangle>;
  });
  return <group id={colorId(board, "palette")} x={8} y={geometry.areaY} w={geometry.content} h={geometry.areaHeight}
    overflow-x="hidden" overflow-y="auto" visible={state.variant === "palette"}>{rows}</group>;
}
