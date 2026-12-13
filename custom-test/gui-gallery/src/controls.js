import { Button, Checkbox, Option, ScrollArea, Select, Slider, TextArea, TextInput } from "@jayess/gui";
import { Clock } from "@jayess/gui/clock";

export function GalleryControls({ state, theme }) {
  return <ScrollArea id="controls" x={10} y={8} w={274} h={534} overflowX="hidden">
    <Button id="save" label="Save" x={8} y={8} w={94} theme={theme}
      style={{ fill: "#275b87", textColor: "#fff", transitionMs: 160 }}
      onClick={() => { state.saves = state.saves + 1; }}/>
    <Checkbox id="alerts" label="Alerts" x={112} y={8} w={134} theme={theme}
      onChange={(value = false) => { state.alerts = value; }}/>
    <TextInput id="city" x={8} y={56} w={238} h={34} placeholder="Search cities" theme={theme}
      suggestions={["Stockholm", "Oslo", "Stavanger", "Toulouse", "Bristol"]}
      onChange={(value = "") => { state.city = value; }}/>
    <TextInput id="password" x={8} y={99} w={238} h={34} type="password" placeholder="Password" theme={theme}/>
    <Select id="quality" x={8} y={142} w={238} h={34} value="normal" autocomplete={true} theme={theme}>
      <Option value="draft">Draft</Option>
      <Option value="normal">Normal</Option>
      <Option value="high">High quality</Option>
      <Option value="lossless" disabled={true}>Lossless</Option>
    </Select>
    <ScrollArea id="notes" x={8} y={185} w={250} h={102} overflowX="hidden">
      <TextArea id="notes-editor" w={222} h={91} theme={theme}
        value={"Meeting notes\n\nReview the schedule and pick a date range."}/>
      <TextArea id="followup" y={101} w={222} h={66} theme={theme} placeholder="Follow-up notes"/>
    </ScrollArea>
    <Slider id="volume" x={8} y={310} w={203} value={40} min={0} max={100} step={5} theme={theme}/>
    <Slider id="balance" x={229} y={310} h={142} orientation="vertical" min={-10} max={10} theme={theme}/>
    <Clock id="clock-local" x={8} y={351} w={205} showDate={true} theme={theme}/>
    <Clock id="clock-auckland" x={8} y={394} w={219} showDate={true}
      timeZone="Pacific/Auckland" offset={{ hours: 2 }} theme={theme}/>
  </ScrollArea>;
}
