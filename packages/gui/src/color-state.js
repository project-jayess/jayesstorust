import { focusElement, focusedElement, setAttribute, textValue } from "jayess:canvas";
import { rgba } from "jayess:color";
import { startsWith } from "jayess:string";
import { readColor } from "./color-format.js";
import { equalColor, hsvColor, toHsv } from "./color-model.js";
import { colorId } from "./color-layout.js";
import { refreshColor } from "./color-render.js";

export function chooseVariant(surface, { control, variant }) {
  if (variant !== control.state.variant) {
    control.state.variant = variant;
    refreshColor(surface, { control });
  }
}

export function updateColor(surface, { control, color, hsv }) {
  const { state, popover, change } = control;
  const changed = !equalColor(state.color, color);
  state.color = color;
  state.hsv = hsv;
  if (!popover) {
    state.committed = color;
    state.savedHsv = hsv;
  }
  refreshColor(surface, { control });
  if (!popover && changed) { change(color); }
}

export function changeHsv(surface, { control, hsv }) {
  updateColor(surface, { control, hsv, color: hsvColor(hsv, control.state.color.alpha) });
}

export function changeOpacity(surface, { control, alpha }) {
  const { state, showAlpha } = control;
  if (!showAlpha) { return; }
  const { red, green, blue } = state.color;
  updateColor(surface, { control, hsv: state.hsv, color: rgba(red, green, blue, alpha) });
}

export function submitColorEdit(surface, { control, format }) {
  const { state, showAlpha, board, visuals } = control;
  const id = colorId(board, format);
  const value = textValue(surface, id) ?? "";
  const parsed = readColor({ format, value, currentAlpha: state.color.alpha, currentHue: state.hsv.hue, showAlpha });
  setAttribute(surface, id, "outline", parsed === null ? visuals.errorOutline : visuals.focusOutline);
  if (parsed !== null) { updateColor(surface, { control, color: parsed.color, hsv: toHsv(parsed.color, parsed.hue) }); }
}

export function showPicker(surface, { control }) {
  if (!control.state.open) { control.state.open = setAttribute(surface, control.board, "visible", "true"); }
}

export function finishPicker(surface, { control, apply, restoreFocus }) {
  const { state, id, board, popover, change } = control;
  if (!popover || !state.open) { return; }
  const changed = !equalColor(state.color, state.committed);
  if (apply) {
    state.committed = state.color;
    state.savedHsv = state.hsv;
  } else {
    state.color = state.committed;
    state.hsv = state.savedHsv;
  }
  state.open = false;
  setAttribute(surface, board, "visible", "false");
  refreshColor(surface, { control });
  if (restoreFocus) { focusElement(surface, id); }
  if (apply && changed) { change(state.committed); }
}

export function blurPicker(surface, { control }) {
  if (!control.popover || !control.state.open) { return; }
  const focused = focusedElement(surface) ?? "";
  if (focused !== control.id && !startsWith(focused, `${control.board}--`)) {
    finishPicker(surface, { control, apply: false, restoreFocus: false });
  }
}

export function keyPicker(surface, { control, key }) {
  if (key === "escape") { finishPicker(surface, { control, apply: false, restoreFocus: true }); }
}
