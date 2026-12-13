import { map } from "jayess:array";
import { choose, highlight } from "./choice-state.js";
import { optionId } from "./choice-options.js";

export function ChoiceMenu({ control, width }) {
  const context = control;
  const { id, menuId, options, rowHeight, visuals } = control;
  const rows = map(options, ({ index, label, disabled }) => {
    const selected = index;
    return <rectangle id={optionId(menuId, index)} w={width} h={rowHeight} y={index * rowHeight}
      fill={disabled ? visuals.disabledFill : visuals.optionFill}
      font-color={disabled ? visuals.disabledText : visuals.optionText}
      font-family={visuals.fontFamily} font-size={visuals.fontSize} padding={visuals.padding}
      text-align-x="left" text-align-y="middle" focus-owner={id} disabled={disabled}
      pointer-events="bounding-box"
      onClick={(event, surface) => { choose(surface, context, selected); }}
      onHover={(event, surface) => {
        if (event.type === "mouseover") { highlight(surface, context, selected); }
      }}>{label}</rectangle>;
  });
  return <group id={menuId} w={width} h={rowHeight} visible={false} position="fixed"
    anchor={id} overflow-x="hidden" overflow-y="auto">{rows}</group>;
}
