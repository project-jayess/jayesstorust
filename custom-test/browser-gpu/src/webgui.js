import { loadDir } from "jayess:webgui";
import { start } from "./controls.js";

function main() {
  return start(loadDir("./site", { title: "GPU scene with WebGUI", width: 980, height: 620 }));
}
