import { requestSceneFrame, setAttribute, setAttributes } from "jayess:canvas";
import { ColorTransition } from "./color-transition.js";
import { controlStyle } from "./control-style.js";

function colors({
  fill = "#245488", hoverFill = "#3070ae", pressedFill = "#193d64",
  disabledFill = "#667080", outline = "#1a3d63", focusOutline = "#e49625",
  textColor = "#fff", fontFamily = "", fontSize = 14, transitionMs = 0,
  padding = 6, cornerRadius = 5, outlineWidth = 1, focusWidth = 2,
}) {
  return { fill, hoverFill, pressedFill, disabledFill, outline, focusOutline,
    textColor, fontFamily, fontSize, transitionMs, padding, cornerRadius, outlineWidth, focusWidth };
}

function appearance({ hovered, pressed, focused },
  { fill, hoverFill, pressedFill, disabledFill, outline, focusOutline, outlineWidth, focusWidth }, disabled) {
  const background = disabled ? disabledFill : pressed ? pressedFill : hovered ? hoverFill : fill;
  return { fill: background, outline: focused ? focusOutline : outline, outlineWidth: focused ? focusWidth : outlineWidth };
}

function caption(checked, label) {
  return `${checked ? "[x]" : "[ ]"}  ${label}`;
}

function paint(surface, id, { fill, outline, outlineWidth }, motion) {
  setAttributes(surface, id, { fill: motion.retarget(fill), outline, "outline-thickness": `${outlineWidth}` });
  if (motion.active()) { requestSceneFrame(surface, id, 16); }
}

export function action({ id = "", label = "", onClick = () => null, onChange = (value = false) => null,
  toggle = false, checked = false, disabled = false, x = 0, y = 0, w = 128, h = 36,
  align = "center", theme = {}, style = {} }) {
  const visuals = colors(controlStyle({ theme, style }));
  const activate = onClick;
  const change = onChange;
  const state = { hovered: false, pressed: false, focused: false, checked };
  const text = toggle ? caption(checked, label) : label;
  const background = disabled ? visuals.disabledFill : visuals.fill;
  const motion = new ColorTransition(background, visuals.transitionMs);
  return (<rectangle id={id} x={x} y={y} w={w} h={h} corners={visuals.cornerRadius} padding={visuals.padding}
    fill={background} outline={visuals.outline} outline-thickness={visuals.outlineWidth}
    font-color={visuals.textColor} font-family={visuals.fontFamily} font-size={visuals.fontSize}
    text-align-x={align} focusable={true} disabled={disabled}
    onClick={(event, surface) => {
      if (toggle) {
        state.checked = !state.checked;
        setAttribute(surface, id, "text", caption(state.checked, label));
        change(state.checked);
      } else {
        activate();
      }
    }}
    onHover={(event, surface) => {
      state.hovered = event.type === "mouseover";
      paint(surface, id, appearance(state, visuals, disabled), motion);
    }}
    onPress={(event, surface) => {
      state.pressed = event.pressed;
      paint(surface, id, appearance(state, visuals, disabled), motion);
    }}
    onFocus={(event, surface) => {
      state.focused = true;
      paint(surface, id, appearance(state, visuals, disabled), motion);
    }}
    onBlur={(event, surface) => {
      state.focused = false;
      paint(surface, id, appearance(state, visuals, disabled), motion);
    }}
    onFrame={(event, surface) => {
      if (motion.active()) {
        setAttribute(surface, id, "fill", motion.sample());
        if (motion.active()) { requestSceneFrame(surface, id, 16); }
      }
    }}>{text}</rectangle>);
}
