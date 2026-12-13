import { ColorPicker } from "@jayess/gui/color";
import { Clock } from "@jayess/gui/clock";
import { Hint, Label, Panel } from "./layout.js";

export function ColorTimePage({ state, theme }) {
  const report = (color = { red: 0, green: 0, blue: 0, alpha: 1 }) => {
    state.colorChanges = state.colorChanges + 1;
    state.note = `RGBA ${color.red}, ${color.green}, ${color.blue}, ${color.alpha}`;
  };
  return <group>
    <Panel x={16} w={484} h={538} title="Live color editing">
      <ColorPicker id="live-color" x={14} y={44} w={456} variant="spectrum" theme={theme}
        value={{ red: 28, green: 139, blue: 130, alpha: 0.75 }} onChange={report}/>
      <Hint x={14} y={387} w={450} h={72}>Switch among Palette, Spectrum, Wheel, and Channels. Try changing opacity, then edit Hex, RGBA, or HSL and press Enter.</Hint>
      <Hint x={14} y={467} w={450} h={55}>Use arrow keys on the focused plane, wheel, or slider. The status line reports each committed value.</Hint>
    </Panel>
    <Panel x={512} w={496} h={155} title="Draft color and popover">
      <ColorPicker id="draft-color" x={14} y={44} w={466} variant="palette" presentation="popover"
        label="Open color draft" theme={theme} showAlpha={false} onChange={report}/>
      <Hint x={14} y={96} w={461} h={47}>Apply commits the draft. Cancel and Escape discard it and return focus.</Hint>
    </Panel>
    <Panel x={512} y={167} w={496} h={371} title="Live clocks">
      <Label x={14} y={50}>Local time · 24-hour clock</Label>
      <Clock id="local-clock" x={14} y={76} w={461} h={41} showDate={true} theme={theme}
        style={{ fontSize: 24, color: "#143f61" }}/>
      <Label x={14} y={130}>UTC · 12-hour clock</Label>
      <Clock id="utc-clock" x={14} y={157} w={461} h={41} timeZone="UTC" hourCycle={12} theme={theme}
        style={{ fontSize: 24, color: "#143f61" }}/>
      <Label x={14} y={211}>Auckland · signed calendar and elapsed offsets</Label>
      <Clock id="shifted-clock" x={14} y={238} w={461} h={41} showDate={true} timeZone="Pacific/Auckland"
        offset={{ years: 1, days: -2, hours: 3, minutes: -30, seconds: 15 }} theme={theme}
        style={{ fontSize: 24, color: "#11615d" }}/>
      <Hint x={14} y={298} w={461}>+1 year, −2 days, +3 hours, −30 minutes, +15 seconds. Each clock should tick without input.</Hint>
    </Panel>
  </group>;
}
