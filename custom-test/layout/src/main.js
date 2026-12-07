import * as layout from "jayess:layout";
import { print } from "jayess:console";

function main() {
  const area = layout.rect(2, 4, 12, 8);
  if (!layout.contains(area, 2, 4) || layout.contains(area, 14, 4)) { return 1; }
  const overlap = layout.intersect(area, { height: 8, width: 9, y: 8, x: 10 });
  if (overlap === null || overlap.x !== 10 || overlap.y !== 8 || overlap.width !== 4 || overlap.height !== 4) { return 2; }
  if (layout.intersect(area, layout.rect(14, 4, 2, 2)) !== null) { return 3; }
  const inset = layout.inset(area, 20);
  if (inset.x !== 8 || inset.y !== 8 || inset.width !== 0 || inset.height !== 0) { return 4; }
  const expanded = layout.inset(area, -2);
  if (expanded.x !== 0 || expanded.y !== 2 || expanded.width !== 16 || expanded.height !== 12) { return 5; }
  var horizontal = 0;
  for (const cell of layout.row(area, 3)) {
    if (cell.x !== 2 + horizontal * 4 || cell.y !== 4 || cell.width !== 4 || cell.height !== 8) { return 6; }
    horizontal = horizontal + 1;
  }
  var vertical = 0;
  for (const cell of layout.column(area, 2)) {
    if (cell.y !== 4 + vertical * 4 || cell.width !== 12 || cell.height !== 4) { return 7; }
    vertical = vertical + 1;
  }
  var count = 0;
  for (const cell of layout.grid(area, 2, 2)) {
    if (cell.x !== 2 + count % 2 * 6 || cell.width !== 6 || cell.height !== 4) { return 8; }
    if (count < 2 && cell.y !== 4 || count >= 2 && cell.y !== 8) { return 9; }
    count = count + 1;
  }
  if (horizontal !== 3 || vertical !== 2 || count !== 4) { return 10; }
  try { layout.rect(0, 0, -1, 2); return 11; } catch (message) {}
  try { layout.grid(area, 0, 2); return 12; } catch (message) {}
  print(42);
  return 42;
}
