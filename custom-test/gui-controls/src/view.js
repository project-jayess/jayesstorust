import { Button, Checkbox, ScrollArea, TextArea, TextInput } from "@jayess/gui";

export function view(state) {
  return (<scene w="180" h="112" background="#fff">
    <ScrollArea id="pane" w={176} h={88} overflow="scroll">
      <Button id="action" label="Run" x={2} y={2} w={140} h={22}
        style={{ hoverFill: "#750" }}
        onClick={() => { state.clicks = state.clicks + 1; }}/>
      <Button id="disabled" label="Disabled" x={2} y={26} w={140} h={22} disabled={true}
        onClick={() => { state.clicks = state.clicks + 100; }}/>
      <Checkbox id="flag" label="Enable previews" x={2} y={50} w={140} h={22}
        checked={state.checked} onChange={(checked = false) => {
          state.checked = checked;
          state.changes = state.changes + 1;
        }}/>
      <TextArea id="editor" x={2} y={76} w={124} h={36} value="Notes"/>
      <TextInput id="password" x={2} y={116} w={140} h={24} type="password" placeholder="Password"/>
    </ScrollArea>
    <text id="status" x="2" y="91" w="176" h="20" font-size="12">Clicks: 0</text>
  </scene>);
}
