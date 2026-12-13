import { setAttributes } from "jayess:canvas";
import { get, length } from "jayess:array";
import { isFinite } from "jayess:number";
import { editClipboard } from "./clipboard.js";
import { controlStyle } from "./control-style.js";
import { choiceStyle } from "./choice-style.js";
import { emptyChoices, selectedIndex } from "./choice-options.js";
import { ChoiceMenu } from "./choice-menu.js";
import { filterChoices } from "./choice-filter.js";
import { dismissEditor, editorKey, submitEditor, textChoices, textEdited } from "./editable-choices.js";

function field({ id = "", value = "", placeholder = "", type = "text",
  onChange = (value = "") => null, onSubmit = (value = "") => null,
  x = 0, y = 0, w = 160, h = 36, disabled = false, theme = {}, style = {},
  rowHeight = 30, maxRows = 5 }, singleLine, { options, restricted }) {
  const enabled = singleLine && type !== "password" && (restricted || length(options) > 0);
  if (enabled && (!isFinite(rowHeight) || rowHeight <= 0 || !isFinite(maxRows) || maxRows < 1 || maxRows % 1 !== 0)) {
    throw "Suggestions require a positive row height and a positive whole maxRows";
  }
  const mode = restricted ? "editable" : "suggest";
  const visuals = choiceStyle(controlStyle({ theme, style }), restricted ? "#e6eaf0" : null);
  const submit = onSubmit;
  const selected = restricted ? selectedIndex({ options }, value) : -1;
  const initial = get(options, selected);
  const text = restricted ? initial?.label ?? "" : value;
  const state = { selected, highlight: -1, open: false, query: "", draft: false };
  const control = { id, enabled, mode, state, menuId: `${id}--options`, options, visuals,
    rowHeight, maxRows, triggerHeight: h, change: onChange };
  const editor = (<rectangle id={id} x={enabled ? 0 : x} y={enabled ? 0 : y} w={w} h={h}
    corners={visuals.cornerRadius} padding={visuals.padding}
    fill={disabled ? visuals.disabledFill : visuals.fill} outline={visuals.outline} outline-thickness={visuals.outlineWidth}
    text-align-x="left" text-align-y="top"
    font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.textColor}
    text={text} placeholder={placeholder}
    text-input={true} text-single-line={singleLine} text-password={singleLine && type === "password"}
    overflow-x={singleLine ? "auto" : "hidden"} overflow-y={singleLine ? "hidden" : "auto"}
    disabled={disabled}
    onChange={(event, surface) => { textEdited(surface, { control }); }}
    onSubmit={(event, surface) => { submitEditor(surface, { control, submit }); }}
    onKeyDown={enabled ? (event, surface) => { editorKey(surface, event, control); } : null}
    onClick={restricted ? (event, surface) => {
      if (!state.open && !state.draft) { filterChoices(surface, control, ""); }
    } : null}
    onClipboard={(event, surface) => {
      if (editClipboard(event, surface)) { textEdited(surface, { control }); }
    }}
    onFocus={(event, surface) => {
      setAttributes(surface, id, { outline: visuals.focusOutline, "outline-thickness": `${visuals.focusWidth}` });
    }}
    onBlur={(event, surface) => {
      if (enabled) { dismissEditor(surface, control); }
      setAttributes(surface, id, { outline: visuals.outline, "outline-thickness": `${visuals.outlineWidth}` });
    }}/>);
  return enabled ? <group x={x} y={y} w={w} h={h}>{editor}<ChoiceMenu control={control} width={w}/></group> : editor;
}

export function TextInput(props = {}) {
  const { suggestions = [] } = props;
  return field(props, true, { options: textChoices({ suggestions }), restricted: false });
}

export function TextArea(props = {}) {
  return field(props, false, { options: emptyChoices(), restricted: false });
}

export function optionField({ props, options }) {
  return field(props, true, { options, restricted: true });
}
