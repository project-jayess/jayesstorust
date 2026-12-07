import * as canvas from "jayess:canvas";
import { createFont } from "jayess:font";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function main() {
  const font = createFont("dot", { A: ["1"], "?": ["1"] },
    { charWidth: 1, charHeight: 1, advance: 2, baseline: 1, lineHeight: 2 });
  const surface = canvas.create(6, 8);
  const bounds = { x: 1, y: 1, width: 4, height: 4 };
  const content = "AéA\n";
  const result = canvas.measureTextBox(surface, content, bounds, { font: font });
  if (result.width !== 4 || result.height !== 6 || result.lineHeight !== 2) { return 1; }
  const expected = ["Aé", "A", ""];
  const widths = [4, 2, 0];
  var index = 0;
  for (const line of result.lines) {
    if (index >= 3 || line !== expected[index]) { return 2; }
    index++;
  }
  if (index !== 3) { return 3; }
  index = 0;
  for (const width of result.lineWidths) {
    if (index >= 3 || width !== widths[index]) { return 4; }
    index++;
  }
  if (index !== 3) { return 5; }
  canvas.drawTextBox(surface, content, bounds, { font: font, color: rgba(42, 0, 0, 1) });
  const wrapped = canvas.getPixel(surface, 1, 3);
  if (wrapped?.red !== 42) { return 6; }
  try { canvas.measureTextBox(surface, "A", { x: 0, y: 0, width: -1, height: 4 }); return 7; }
  catch (message) {
    if (message !== "canvas.measureTextBox: expected finite bounds with nonnegative dimensions") { return 8; }
  }
  print(42);
  return 42;
}
