import { setAttribute } from "jayess:canvas";
import { colorId, colorLane } from "./color-layout.js";
import { laneInput } from "./color-gestures.js";
import { blurPicker } from "./color-state.js";

function ColorLane({ control, name, label, row }) {
  const context = control;
  const { board, geometry, visuals } = control;
  const lane = colorLane({ control, name });
  const { content, laneY, laneX, laneHeight, thumb } = geometry;
  const width = content - laneX;
  const id = colorId(board, name);
  return <group id={colorId(board, `lane-${name}`)} x={8} y={laneY + row * laneHeight} w={content} h={laneHeight}
    visible={lane.visible}>
    <text w={laneX} h={laneHeight} text={label} text-align-y="middle" pointer-events="none"
      font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.textColor}/>
    <rectangle id={id} x={laneX} y={2} w={width} h={laneHeight - 5} corners="3"
      fill-gradient={lane.gradient} outline={visuals.outline} focusable={true}
      onPress={(event, surface) => { if (event.pressed) { laneInput(surface, { control: context, name, event }); } }}
      onDrag={(event, surface) => { laneInput(surface, { control: context, name, event }); }}
      onKeyDown={(event, surface) => { laneInput(surface, { control: context, name, event }); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => {
        setAttribute(surface, id, "outline", visuals.outline);
        blurPicker(surface, { control: context });
      }}/>
    <ellipse id={colorId(board, `thumb-${name}`)} x={laneX + lane.ratio * (width - thumb)}
      y={(laneHeight - thumb) / 2} w={thumb} h={thumb} fill="#fff" outline="#102840" pointer-events="none"/>
  </group>;
}

export function ColorLanes({ control }) {
  return <group w={control.geometry.width} h={control.geometry.height}>
    <ColorLane control={control} name="hue" label="Hue" row={0}/>
    <ColorLane control={control} name="saturation" label="Saturation" row={0}/>
    <ColorLane control={control} name="value" label="Value" row={1}/>
    <ColorLane control={control} name="opacity" label="Opacity" row={2}/>
  </group>;
}
