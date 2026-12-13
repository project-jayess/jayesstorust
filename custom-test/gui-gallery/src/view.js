import { DatePicker } from "@jayess/gui/calendar";
import { ColorPicker } from "@jayess/gui/color";
import { GalleryControls } from "./controls.js";

export function galleryScene(state) {
  const theme = { fontFamily: "gallery-ui", fontSize: 14, fill: "#fff", textColor: "#17324d", focusOutline: "#3077a3" };
  return <scene w="852" h="568" background="#edf3f7">
    <GalleryControls state={state} theme={theme}/>
    <DatePicker id="range" x={302} y={8} w={536} mode="range" rowHeight={25} theme={theme}
      onChange={(period = { start: "", end: "" }) => { state.period = `${period.start} / ${period.end}`; }}/>
    <text x="302" y="242" w="168" h="20" font-family="gallery-ui">Week</text>
    <text x="486" y="242" w="168" h="20" font-family="gallery-ui">Month</text>
    <text x="670" y="242" w="168" h="20" font-family="gallery-ui">Year</text>
    <DatePicker id="week" x={302} y={266} w={168} mode="week" presentation="popover" theme={theme}/>
    <DatePicker id="month" x={486} y={266} w={168} mode="month" presentation="popover" theme={theme}/>
    <DatePicker id="year" x={670} y={266} w={168} mode="year" presentation="popover" theme={theme}/>
    <ColorPicker id="accent" x={302} y={318} w={316} presentation="popover" theme={theme}
      label="Accent color" onChange={(color = { red: 0, green: 0, blue: 0, alpha: 1 }) => { state.accent = color.red; }}/>
    <text id="activity" x="21" y="533" w="805" h="24" font-family="gallery-ui">Saved 0 times</text>
  </scene>;
}
