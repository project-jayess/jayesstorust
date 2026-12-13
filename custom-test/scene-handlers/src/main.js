import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { scene } from "./scene.js";

function press(surface, y) {
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 4, y, button: "left" });
}

function release(surface, y) {
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 4, y, button: "left" });
}

function main() {
  const state = { clicks: 0, hover: "", changes: 0 };
  const separate = { clicks: 0, hover: "", changes: 0 };
  const surface = canvas.renderScene(scene(state, 1));
  const other = canvas.renderScene(scene(separate, 1));
  press(surface, 4);
  release(surface, 42);
  if (state.clicks !== 0 || state.hover !== "mouseout") { return 1; }
  press(surface, 4);
  release(surface, 4);
  if (state.clicks !== 1 || state.hover !== "mouseover" || separate.clicks !== 0) { return 2; }
  press(other, 4);
  canvas.dispatchEvent(other, { type: "mouseLeave" });
  release(other, 4);
  if (separate.clicks !== 0) { return 3; }

  press(surface, 26);
  release(surface, 26);
  canvas.dispatchEvent(surface, { type: "textInput", text: "!" });
  if (state.changes !== 1 || separate.changes !== 0) { return 4; }

  canvas.drawScene(surface, canvas.parseScene(scene(state, 10)));
  press(surface, 4);
  release(surface, 4);
  if (state.clicks !== 11) { return 5; }
  if (!canvas.setAttribute(surface, "action", "disabled", "true")) { return 6; }
  press(surface, 4);
  release(surface, 4);
  if (state.clicks !== 11) { return 6; }

  canvas.drawScene(surface, canvas.parseScene(<scene w="60" h="44">
    <rectangle id="action" w="40" h="18" fill="#234"/>
  </scene>));
  press(surface, 4);
  release(surface, 4);
  if (state.clicks !== 11) { return 7; }
  print("JSX handlers ran once on their owning surface.");
  return 42;
}
