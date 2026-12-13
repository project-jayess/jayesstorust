import { setAttribute } from "jayess:canvas";
import { editClipboard } from "./clipboard.js";
import { hexText, hslText, rgbaText } from "./color-format.js";
import { colorId } from "./color-layout.js";
import { blurPicker, keyPicker, submitColorEdit } from "./color-state.js";

function ColorField({ control, format, label, text, row }) {
  const context = control;
  const { board, geometry, visuals } = control;
  const id = colorId(board, format);
  const y = row * 39;
  return <group y={y} w={geometry.content} h={35}>
    <text w={56} h={35} font-family={visuals.fontFamily} font-size={visuals.fontSize}
      font-color={visuals.textColor} text-align-y="middle" pointer-events="none">{label}</text>
    <rectangle id={id} x={64} w={geometry.content - 64} h={34}
      corners={visuals.cornerRadius} padding={visuals.padding} fill={visuals.fieldFill} outline={visuals.outline}
      font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.textColor}
      text={text} text-input={true} text-single-line={true} overflow-x="auto" overflow-y="hidden"
      text-align-x="left" text-align-y="middle"
      onSubmit={(event, surface) => { submitColorEdit(surface, { control: context, format }); }}
      onClipboard={(event, surface) => { editClipboard(event, surface); }}
      onKeyDown={(event, surface) => { keyPicker(surface, { control: context, key: event.key }); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => {
        setAttribute(surface, id, "outline", visuals.outline);
        blurPicker(surface, { control: context });
      }}/>
  </group>;
}

export function ColorFields({ control }) {
  const { board, geometry, state, showAlpha } = control;
  const format = { color: state.color, showAlpha };
  return <group id={colorId(board, "channels")} x={8} y={geometry.areaY} w={geometry.content} h={geometry.areaHeight}
    visible={state.variant === "channels"}>
    <ColorField control={control} format="hex" label="Hex" text={hexText(format)} row={0}/>
    <ColorField control={control} format="rgba" label={showAlpha ? "RGBA" : "RGB"} text={rgbaText(format)} row={1}/>
    <ColorField control={control} format="hsl" label="HSL" text={hslText({ hsv: state.hsv })} row={2}/>
  </group>;
}
