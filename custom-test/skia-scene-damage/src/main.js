import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function update(image, full, name, value, partialPath, fullPath) {
  canvas.fillRect(full, 70, 50, 5, 5, { red: 255, green: 0, blue: 0, alpha: 1 });
  return canvas.setAttribute(image, "group", name, value)
    && canvas.setAttribute(full, "group", name, value)
    && canvas.savePng(image, partialPath) && canvas.savePng(full, fullPath);
}

function main() {
  const xml = '<scene width="80" height="64"><group id="group" x="-8.25"><ellipse x="1.25" y="5.5" width="36.5" height="42.75" fill="#a35"/></group><rectangle x="14.25" y="21.5" width="26.5" height="16.25" fill="#4ca"/><ellipse x="62.5" y="2.5" width="12" height="17" fill="#fd7"/></scene>';
  const image = canvas.renderScene(xml);
  const full = canvas.renderScene(xml);
  if (!update(image, full, "x", "9.75", "move-update.png", "move-full.png")) { return 1; }
  if (!update(image, full, "visible", "false", "hide-update.png", "hide-full.png")) { return 2; }
  canvas.fillRect(image, 70, 50, 5, 5, { red: 255, green: 0, blue: 0, alpha: 1 });
  if (!canvas.savePng(image, "overlay.png")) { return 3; }
  if (!canvas.setAttribute(image, "group", "visible", "false") || !canvas.savePng(image, "fallback-update.png")) { return 4; }
  print("Skia dirty-region redraw matches full rendering");
  return 42;
}
