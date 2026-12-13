import { mutable, pop, push, snapshot, get } from "jayess:array";
import { patchScene, scrollElementIntoView } from "jayess:canvas";
import { toLower, trim } from "jayess:string";
import { matchesChoice, nextChoice, optionId } from "./choice-options.js";
import { menuHeight } from "./choice-state.js";

export function filterChoices(surface, { menuId, options, rowHeight, maxRows, triggerHeight, state, visuals }, text) {
  const query = toLower(trim(text));
  if (state.open && state.query === query) { return; }
  const preferred = state.open ? state.highlight : query === "" ? state.selected : -1;
  const prior = get(options, preferred);
  const active = prior !== null && !prior.disabled && matchesChoice(prior, query)
    ? preferred : nextChoice({ options, query }, -1, 1);
  const edits = mutable([{ id: "", name: "", value: "" }]);
  pop(edits);
  var count = 0;
  for (const option of options) {
    const id = optionId(menuId, option.index);
    const visible = matchesChoice(option, query);
    push(edits, { id, name: "visible", value: visible ? "true" : "false" });
    if (!visible) { continue; }
    const highlighted = option.index === active;
    push(edits, { id, name: "y", value: `${rowHeight * count}` });
    push(edits, { id, name: "fill", value: highlighted ? visuals.activeFill
      : option.disabled ? visuals.disabledFill : visuals.optionFill });
    push(edits, { id, name: "font-color", value: highlighted ? visuals.activeText
      : option.disabled ? visuals.disabledText : visuals.optionText });
    count = count + 1;
  }
  const open = count > 0;
  push(edits, { id: menuId, name: "visible", value: open ? "true" : "false" });
  if (open) {
    const height = menuHeight(surface, { rowHeight, maxRows, triggerHeight }, count);
    push(edits, { id: menuId, name: "h", value: `${height}` });
  }
  if (patchScene(surface, snapshot(edits))) {
    state.query = query;
    state.open = open;
    state.highlight = active;
    if (active >= 0) { scrollElementIntoView(surface, optionId(menuId, active)); }
  }
}
