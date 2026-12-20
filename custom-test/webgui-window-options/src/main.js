import { loadDir } from "jayess:webgui";

function main() {
  loadDir("./site", {
    title: "WebGUI Window Options",
    width: 520,
    height: 260,
    x: 120,
    y: 100,
    opacity: 0.92,
    alwaysOnTop: true,
    frame: false,
  });
  return 0;
}
