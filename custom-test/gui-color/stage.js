import { stageGuiProbe } from "../gui-controls/stage.js";

export function stageColorPicker(root) {
  return stageGuiProbe(root, new URL("src/", import.meta.url), [new URL("../gui-autocomplete/src/input.js", import.meta.url)]);
}
