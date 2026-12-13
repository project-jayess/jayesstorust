import { action } from "./action.js";

export function Checkbox({ id = "", label = "", checked = false, onChange = (value = false) => null,
  x = 0, y = 0, w = 128, h = 36, disabled = false, theme = {}, style = {} }) {
  return action({ id, label, checked, onChange, x, y, w, h, disabled, theme, style, align: "left", toggle: true });
}
