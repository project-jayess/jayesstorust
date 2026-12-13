import { get, length, push } from "jayess:array";
import { setAttribute, textValue } from "jayess:canvas";
import { emptyChoices } from "./choice-options.js";
import { choose, closeChoices, moveHighlight } from "./choice-state.js";
import { filterChoices } from "./choice-filter.js";

export function textChoices({ suggestions }) {
  const options = emptyChoices();
  for (const value of suggestions) {
    const label = value ?? "";
    push(options, { index: length(options), value: label, label, disabled: false });
  }
  return options;
}

export function textEdited(surface, { control }) {
  const { id, enabled, mode, state, change } = control;
  const value = textValue(surface, id) ?? "";
  if (mode === "editable") { state.draft = true; }
  if (enabled) {
    filterChoices(surface, control, value);
  }
  if (mode === "suggest") { change(value); }
}

export function dismissEditor(surface, { id, mode, state, menuId, options, visuals }) {
  closeChoices(surface, { state, menuId, options, visuals });
  if (mode === "editable" && state.draft) {
    const selected = get(options, state.selected);
    setAttribute(surface, id, "text", selected?.label ?? "");
    state.draft = false;
  }
}

export function submitEditor(surface, { control, submit }) {
  const { state, mode, id } = control;
  if (state.open && state.highlight >= 0) {
    choose(surface, control, state.highlight);
  } else if (mode === "editable") {
    dismissEditor(surface, control);
  } else {
    closeChoices(surface, control);
    submit(textValue(surface, id) ?? "");
  }
}

export function editorKey(surface, { key }, control) {
  if (key === "escape") { dismissEditor(surface, control); return; }
  if (key !== "up" && key !== "down") { return; }
  const { id, mode, state } = control;
  if (!state.open) {
    const query = mode === "editable" && !state.draft ? "" : textValue(surface, id) ?? "";
    filterChoices(surface, control, query);
    return;
  }
  moveHighlight(surface, { key }, control);
}
