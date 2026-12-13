import { map } from "jayess:array";
import { floor } from "jayess:math";
import { cssColor } from "./color-model.js";

export function ColorSwatch({ id, x, y, w, h, color, visuals, visible = true }) {
  const cols = w / 4;
  const rows = h / 2;
  const tiles = map([0, 1, 2, 3, 4, 5, 6, 7], (index) => {
    const col = index % 4;
    const row = floor(index / 4);
    return <rectangle x={col * cols} y={row * rows} w={cols} h={rows}
      fill={(col + row) % 2 === 0 ? visuals.checkerLight : visuals.checkerDark}
      pointer-events="none"/>;
  });
  return <group x={x} y={y} w={w} h={h} visible={visible}>
    {tiles}
    <rectangle id={id} w={w} h={h} fill={cssColor(color)} outline={visuals.outline} pointer-events="none"/>
  </group>;
}
