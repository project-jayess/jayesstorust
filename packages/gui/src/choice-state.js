import { height, replaceTextValue, scrollElementIntoView, setAttribute, setAttributes, textValue } from "jayess:canvas";
import { max, min } from "jayess:math";
import { get as optionAt, length } from "jayess:array";
import { matchesChoice, nextChoice, optionId } from "./choice-options.js";

export function highlight(surface, { state, menuId, options, visuals }, index) {
  if (!state.open || index === state.highlight) { return; }
  const option = optionAt(options, index);
  if (index >= 0 && (option === null || option.disabled || !matchesChoice(option, state.query))) { return; }
  if (state.highlight >= 0) {
    setAttributes(surface, optionId(menuId, state.highlight), {
      fill: visuals.optionFill, "font-color": visuals.optionText,
    });
  }
  state.highlight = index;
  if (index >= 0) {
    const id = optionId(menuId, index);
    setAttributes(surface, id, { fill: visuals.activeFill, "font-color": visuals.activeText });
    scrollElementIntoView(surface, id);
  }
}

export function closeChoices(surface, { state, menuId, options, visuals }) {
  if (!state.open) { return; }
  highlight(surface, { state, menuId, options, visuals }, -1);
  setAttribute(surface, menuId, "visible", "false");
  state.open = false;
}

export function openChoices(surface, { state, menuId, options, visuals, rowHeight, maxRows, triggerHeight }) {
  const count = length(options);
  if (state.open || count === 0) { return; }
  const viewHeight = menuHeight(surface, { rowHeight, maxRows, triggerHeight }, count);
  state.open = setAttributes(surface, menuId, { h: `${viewHeight}`, visible: "true" });
  if (state.open) {
    const selected = optionAt(options, state.selected);
    const initial = selected !== null && !selected.disabled
      ? state.selected : nextChoice({ options }, -1, 1);
    highlight(surface, { state, menuId, options, visuals }, initial);
  }
}

export function menuHeight(surface, { rowHeight, maxRows, triggerHeight }, count) {
  return min(rowHeight * min(maxRows, count), max(rowHeight, height(surface) - triggerHeight));
}

export function moveHighlight(surface, { key }, control) {
  const { state, options } = control;
  const direction = key === "up" || key === "end" ? -1 : 1;
  const start = key === "home" ? -1 : key === "end" ? length(options)
    : state.highlight < 0 && direction < 0 ? length(options) : state.highlight;
  const next = nextChoice({ options, query: state.query }, start, direction);
  if (next >= 0) { highlight(surface, control, next); }
}

export function choose(surface, { id, state, menuId, options, visuals, change, mode }, index) {
  const option = optionAt(options, index);
  if (!state.open || option === null || option.disabled || !matchesChoice(option, state.query)) { return; }
  closeChoices(surface, { state, menuId, options, visuals });
  if (mode === "suggest") {
    if (replaceTextValue(surface, id, option.label)) { change(textValue(surface, id) ?? ""); }
    return;
  }
  if (mode === "editable") {
    replaceTextValue(surface, id, option.label);
    state.draft = false;
  }
  if (state.selected === index) { return; }
  state.selected = index;
  if (mode === "select") { setAttribute(surface, id, "text", `${option.label}  ▾`); }
  change(option.value);
}
