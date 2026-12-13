import { requestSceneFrame, setAttribute } from "jayess:canvas";
import { formatClock, now, toUnixMillis } from "jayess:date";
import { controlStyle } from "./control-style.js";

function typography({ fontFamily = "", fontSize = 18, textColor = "#172338", color = null }) {
  return { fontFamily, fontSize, color: color ?? textColor };
}

export function Clock({ id = "", timeZone = "", offset = {}, hourCycle = 24, showDate = false,
  x = 0, y = 0, w = 224, h = 32, theme = {}, style = {} }) {
  const options = { timeZone, offset, hourCycle, showDate };
  const visuals = typography(controlStyle({ theme, style }));
  const state = { text: formatClock(now(), options) };
  return (<text id={id} x={x} y={y} w={w} h={h} text={state.text}
    font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.color}
    onFrame={(event, surface) => {
      const instant = now();
      const value = formatClock(instant, options);
      if (value !== state.text) {
        state.text = value;
        setAttribute(surface, id, "text", value);
      }
      const millis = toUnixMillis(instant);
      const intoSecond = ((millis % 1000) + 1000) % 1000;
      requestSceneFrame(surface, id, 1000 - intoSecond);
    }}/>);
}
