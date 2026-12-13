import { setAttribute } from "jayess:canvas";
import { colorId, sweepColors, wheelPoint } from "./color-layout.js";
import { cssColor, hsvColor } from "./color-model.js";
import { planePointer, surfaceKey, wheelPointer } from "./color-gestures.js";
import { blurPicker } from "./color-state.js";

export function ColorSpectrum({ control }) {
  const context = control;
  const { board, geometry, state, visuals } = control;
  const { hsv } = state;
  const hue = cssColor(hsvColor({ hue: hsv.hue, saturation: 1, value: 1 }, 1));
  const id = colorId(board, "plane");
  const thumb = geometry.thumb;
  return <group id={colorId(board, "spectrum")} x={8} y={geometry.areaY} w={geometry.content} h={geometry.areaHeight}
    visible={state.variant === "spectrum"}>
    <rectangle id={id} w={geometry.content} h={geometry.areaHeight}
      fill-gradient={`horizontal;#fff;${hue}`} outline={visuals.outline} focusable={true}
      onPress={(event, surface) => { if (event.pressed) { planePointer(surface, { control: context, event }); } }}
      onDrag={(event, surface) => { planePointer(surface, { control: context, event }); }}
      onKeyDown={(event, surface) => { surfaceKey(surface, { control: context, key: event.key, wheel: false }); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => {
        setAttribute(surface, id, "outline", visuals.outline);
        blurPicker(surface, { control: context });
      }}/>
    <rectangle w={geometry.content} h={geometry.areaHeight} pointer-events="none"
      fill-gradient="vertical;rgba(0,0,0,0);#000"/>
    <ellipse id={colorId(board, "plane-thumb")} x={hsv.saturation * geometry.content - thumb / 2}
      y={(1 - hsv.value) * geometry.areaHeight - thumb / 2} w={thumb} h={thumb}
      fill="#fff" outline="#102840" pointer-events="none"/>
  </group>;
}

export function ColorWheel({ control }) {
  const context = control;
  const { board, geometry, state, visuals } = control;
  const marker = wheelPoint({ hue: state.hsv.hue, geometry });
  const size = geometry.areaHeight;
  const x = (geometry.content - size) / 2;
  const thumb = geometry.thumb;
  const id = colorId(board, "wheel-area");
  return <group id={colorId(board, "wheel")} x={8} y={geometry.areaY} w={geometry.content} h={size}
    visible={state.variant === "wheel"}>
    <ellipse id={id} x={x} w={size} h={size} fill-gradient={`sweep;${sweepColors}`}
      outline={visuals.outline} focusable={true}
      onPress={(event, surface) => { if (event.pressed) { wheelPointer(surface, { control: context, event, dragging: false }); } }}
      onDrag={(event, surface) => { wheelPointer(surface, { control: context, event, dragging: true }); }}
      onKeyDown={(event, surface) => { surfaceKey(surface, { control: context, key: event.key, wheel: true }); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => {
        setAttribute(surface, id, "outline", visuals.outline);
        blurPicker(surface, { control: context });
      }}/>
    <ellipse x={x + size * 0.17} y={size * 0.17} w={size * 0.66} h={size * 0.66}
      fill={visuals.fill} pointer-events="none"/>
    <ellipse id={colorId(board, "wheel-thumb")} x={marker.x - thumb / 2} y={marker.y - thumb / 2}
      w={thumb} h={thumb} fill="#fff" outline="#102840" pointer-events="none"/>
  </group>;
}
