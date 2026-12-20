import { loadDir } from "jayess:cef";
import { start } from "./controls.js";

function main() {
  return start(loadDir("./site", { title: "GPU scene with CEF", width: 980, height: 620 }));
}
