import { stageGuiProbe } from "../gui-controls/stage.js";

export function stageWebView(root) {
  return stageGuiProbe(root, new URL("src/", import.meta.url));
}
