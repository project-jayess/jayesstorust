import { setAttributes } from "jayess:canvas";
import { isFinite } from "jayess:number";
import { get as optionAt } from "jayess:array";
import { controlStyle } from "./control-style.js";
import { ChoiceMenu } from "./choice-menu.js";
import { choiceOptions, selectedIndex } from "./choice-options.js";
import { choose, closeChoices, moveHighlight, openChoices } from "./choice-state.js";
import { choiceStyle } from "./choice-style.js";
import { optionField } from "./text-field.js";

function keyDown(surface, { key }, control) {
  if (key === "escape") {
    closeChoices(surface, control);
    return;
  }
  if (key !== "up" && key !== "down" && key !== "home" && key !== "end") { return; }
  if (!control.state.open) {
    openChoices(surface, control);
    return;
  }
  moveHighlight(surface, { key }, control);
}

export function Select({ id = "", label = "Select", value = "", children = "",
  onChange = (value = "") => null, disabled = false, x = 0, y = 0, w = 160, h = 36,
  rowHeight = 30, maxRows = 5, theme = {}, style = {}, autocomplete = false }) {
  if (!isFinite(rowHeight) || rowHeight <= 0 || !isFinite(maxRows) || maxRows < 1 || maxRows % 1 !== 0) {
    throw "Select requires a positive row height and a positive whole maxRows";
  }
  const options = choiceOptions({ children });
  if (autocomplete) {
    return optionField({ options, props: { id, value, placeholder: label, onChange, disabled,
      x, y, w, h, rowHeight, maxRows, theme, style } });
  }
  const visuals = choiceStyle(controlStyle({ theme, style }), "#e6eaf0");
  const selected = selectedIndex({ options }, value);
  const state = { selected, highlight: -1, open: false, query: "", draft: false };
  const control = { id, menuId: `${id}--options`, state, options, visuals,
    rowHeight, maxRows, triggerHeight: h, change: onChange, mode: "select" };
  const initial = optionAt(options, selected);
  const caption = initial?.label ?? label;
  return <group x={x} y={y} w={w} h={h}>
    <rectangle id={id} w={w} h={h} focusable={true} disabled={disabled} pointer-events="bounding-box"
      corners={visuals.cornerRadius} padding={visuals.padding}
      fill={disabled ? visuals.disabledFill : visuals.fill} font-color={disabled ? visuals.disabledText : visuals.textColor}
      outline={visuals.outline} outline-thickness={visuals.outlineWidth}
      font-family={visuals.fontFamily} font-size={visuals.fontSize} text-align-x="left" text-align-y="middle"
      onClick={(event, surface) => {
        if (!state.open) { openChoices(surface, control); }
        else if (event.button === null && state.highlight >= 0) { choose(surface, control, state.highlight); }
        else { closeChoices(surface, control); }
      }}
      onKeyDown={(event, surface) => { keyDown(surface, event, control); }}
      onFocus={(event, surface) => {
        setAttributes(surface, id, { outline: visuals.focusOutline, "outline-thickness": `${visuals.focusWidth}` });
      }}
      onBlur={(event, surface) => {
        closeChoices(surface, control);
        setAttributes(surface, id, { outline: visuals.outline, "outline-thickness": `${visuals.outlineWidth}` });
      }}>{`${caption}  ▾`}</rectangle>
    <ChoiceMenu control={control} width={w}/>
  </group>;
}
