import { map } from "jayess:array";
import { setAttribute } from "jayess:canvas";
import { ColorFields } from "./color-fields.js";
import { ColorLanes } from "./color-lanes.js";
import { colorId } from "./color-layout.js";
import { ColorPalette } from "./color-palette.js";
import { ColorSpectrum, ColorWheel } from "./color-surfaces.js";
import { ColorSwatch } from "./color-swatch.js";
import { blurPicker, chooseVariant, finishPicker, keyPicker } from "./color-state.js";

function PickerButton({ control, id, command, label, x, y, w, active = false, visible = true }) {
  const context = control;
  const { visuals } = control;
  return <rectangle id={id} x={x} y={y} w={w} h={26} visible={visible}
    fill={active ? visuals.activeFill : visuals.tabFill} font-color={active ? visuals.activeText : visuals.textColor}
    font-family={visuals.fontFamily} font-size={visuals.fontSize} corners={visuals.cornerRadius}
    outline={visuals.outline} text-align-x="center" text-align-y="middle" focusable={true}
    onClick={(event, surface) => {
      if (command === "apply" || command === "cancel") {
        finishPicker(surface, { control: context, apply: command === "apply", restoreFocus: true });
      } else { chooseVariant(surface, { control: context, variant: command }); }
    }}
    onKeyDown={(event, surface) => { keyPicker(surface, { control: context, key: event.key }); }}
    onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
    onBlur={(event, surface) => {
      setAttribute(surface, id, "outline", visuals.outline);
      blurPicker(surface, { control: context });
    }}>{label}</rectangle>;
}

export function ColorPanel({ control }) {
  const context = control;
  const { board, geometry, state, popover, visuals } = control;
  const width = geometry.width;
  const tab = geometry.content / 4;
  const variants = [
    { name: "palette", label: "Palette" }, { name: "spectrum", label: "Spectrum" },
    { name: "wheel", label: "Wheel" }, { name: "channels", label: "Channels" },
  ];
  const tabs = map(variants, ({ name, label }, index) =>
    <PickerButton control={context} id={colorId(board, `tab-${name}`)} command={name} label={label}
      x={8 + index * tab} y={6} w={tab - 3} active={state.variant === name}/>);
  const preview = (geometry.content - 12) / 2;
  return <group w={width} h={geometry.height}>
    <rectangle w={width} h={geometry.height} fill={visuals.fill} outline={visuals.outline}
      pointer-events="none"/>
    {tabs}
    <ColorSwatch id={colorId(board, "current")} x={8} y={37} w={preview} h={23}
      color={state.committed} visuals={visuals} visible={popover}/>
    <ColorSwatch id={colorId(board, "draft")} x={popover ? 20 + preview : 8} y={37}
      w={popover ? preview : geometry.content} h={23} color={state.color} visuals={visuals}/>
    <ColorPalette control={control}/>
    <ColorSpectrum control={control}/>
    <ColorWheel control={control}/>
    <ColorFields control={control}/>
    <ColorLanes control={control}/>
    <PickerButton control={control} id={colorId(board, "cancel")} command="cancel" label="Cancel"
      x={width - 156} y={geometry.actionsY} w={68} visible={popover}/>
    <PickerButton control={control} id={colorId(board, "apply")} command="apply" label="Apply"
      x={width - 80} y={geometry.actionsY} w={72} active={true} visible={popover}/>
  </group>;
}
