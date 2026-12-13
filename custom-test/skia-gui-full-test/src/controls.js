import { Button, Checkbox, Option, Select, Slider, TextArea, TextInput } from "@jayess/gui";
import { Hint, Label, Panel } from "./layout.js";
import { MotionPad } from "./motion.js";
import { ScrollPanel } from "./scroll-panel.js";

function Buttons({ state, theme }) {
  return <Panel x={16} w={475} h={253} title="Buttons and pointer events">
    <Button id="animated-button" label="Animated button" x={14} y={44} w={179} h={38} theme={theme}
      style={{ fill: "#23617e", hoverFill: "#148781", pressedFill: "#154359", textColor: "#fff", transitionMs: 240 }}
      onClick={() => { state.clicks = state.clicks + 1; state.note = `Button clicks ${state.clicks}`; }}/>
    <Button id="disabled-button" label="Disabled" x={205} y={44} w={116} h={38} theme={theme} disabled={true}
      style={{ disabledFill: "#e1e8ed" }} onClick={() => { state.clicks = -100; }}/>
    <Checkbox id="enabled-checkbox" label="Enable alerts" x={14} y={95} w={179} h={38} theme={theme}
      checked={state.checked} style={{ hoverFill: "#d7eee9", pressedFill: "#b8dcd4", transitionMs: 170 }}
      onChange={(checked = false) => { state.checked = checked; state.note = checked ? "Alerts enabled" : "Alerts disabled"; }}/>
    <Checkbox id="disabled-checkbox" label="Locked" x={205} y={95} w={116} h={38} theme={theme}
      checked={true} disabled={true} style={{ disabledFill: "#e1e8ed" }}/>
    <MotionPad state={state}/>
  </Panel>;
}

function Editors({ state, theme }) {
  return <Panel x={503} w={505} h={253} title="Text editing and autocomplete">
    <TextInput id="search-field" x={14} y={44} w={232} h={36} theme={theme} placeholder="Search cities"
      value={state.query} suggestions={["Auckland", "Bristol", "Oslo", "Stockholm", "Stavanger", "Toulouse"]}
      onChange={(value = "") => { state.query = value; state.note = `Search value ${value}`; }}
      onSubmit={(value = "") => { state.note = `Submitted search ${value}`; }}/>
    <TextInput id="password-field" x={258} y={44} w={233} h={36} theme={theme} type="password"
      placeholder="Try a Unicode password" onSubmit={(value = "") => {
        state.note = value === "" ? "Empty password submitted" : "Password submitted. The value stays hidden.";
      }}/>
    <TextArea id="editable-notes" x={14} y={92} w={477} h={100} theme={theme}
      value={"Select part of this line.\nTry Ctrl+A, Ctrl+C, Ctrl+V, and Ctrl+Z.\nType another line to check caret follow."}/>
    <Hint x={14} y={202} w={470}>Tab and Shift+Tab move focus. Enter submits single-line fields. Password fields block copy and cut.</Hint>
  </Panel>;
}

function Choices({ state, theme }) {
  return <Panel x={503} y={265} w={505} h={273} title="Select lists and sliders">
    <Select id="quality-select" x={14} y={46} w={230} h={36} maxRows={3} theme={theme} value={state.quality}
      onChange={(value = "") => { state.quality = value; state.note = `Quality ${value}`; }}>
      <Option value="draft">Draft</Option><Option value="normal">Normal</Option><Option value="high">High</Option>
      <Option value="studio">Studio</Option><Option value="archive">Archive</Option>
      <Option value="lossless" disabled={true}>Lossless (disabled)</Option>
    </Select>
    <Select id="filter-select" x={256} y={46} w={235} h={36} theme={theme} autocomplete={true} label="Filter an option">
      <Option value="spectrum">Spectrum</Option><Option value="spruce">Spruce</Option>
      <Option value="violet">Violet</Option><Option value="vermilion">Vermilion</Option>
    </Select>
    <Label x={14} y={105} w={390}>Stepped horizontal range</Label>
    <Slider id="horizontal-slider" x={14} y={135} w={365} value={state.level} min={0} max={100} step={5} theme={theme}
      style={{ track: "#ccdce5", thumb: "#11706e", thumbSize: 18 }}
      onChange={(value = 0) => { state.level = value; state.note = `Horizontal slider ${value}`; }}/>
    <Slider id="vertical-slider" x={440} y={104} h={144} min={-10} max={10} step={2} theme={theme}
      orientation="vertical" onChange={(value = 0) => { state.note = `Vertical slider ${value}`; }}/>
    <Label x={14} y={179} w={400}>Disabled range</Label>
    <Slider id="disabled-slider" x={14} y={205} w={365} value={30} disabled={true} theme={theme}/>
  </Panel>;
}

export function ControlsPage({ state, theme }) {
  return <group>
    <Buttons state={state} theme={theme}/><Editors state={state} theme={theme}/>
    <ScrollPanel state={state} theme={theme}/><Choices state={state} theme={theme}/>
  </group>;
}
