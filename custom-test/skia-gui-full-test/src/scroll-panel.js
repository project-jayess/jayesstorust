import { ScrollArea, TextArea } from "@jayess/gui";
import { Hint, Label, Panel } from "./layout.js";

export function ScrollPanel({ theme, state }) {
  return <Panel x={16} y={265} w={475} h={273} title="Nested scrolling">
    <Hint x={14} y={39}>Wheel, drag either thumb, or click its track. Try the inner editor first.</Hint>
    <ScrollArea id="outer-scroll" x={14} y={66} w={447} h={191} overflow="scroll">
      <rectangle w="618" h="352" fill="#e9f2f7" corners="5" pointer-events="none"/>
      <Label x={12} y={6}>Outer viewport · start</Label>
      <ScrollArea id="inner-scroll" x={12} y={37} w={350} h={128} overflowX="hidden">
        <TextArea id="scroll-editor" w={319} h={112} theme={theme} onChange={(value = "") => {
          state.note = "Inner editor changed. Try arrow keys and caret follow.";
        }} value={"Line 1 · select this text\nLine 2 · copy and paste\nLine 3 · caret follows input\nLine 4 · wheel down\nLine 5 · keep scrolling\nLine 6 · inner end"}/>
        <Label y={158} w={300}>Inner viewport · end</Label>
      </ScrollArea>
      <rectangle x="472" y="30" w="132" h="132" fill="#bfd5e3" corners="9" pointer-events="none"/>
      <Label x={498} y={77} w={98}>Right edge</Label>
      <Label x={12} y={309}>Outer viewport · end</Label>
    </ScrollArea>
  </Panel>;
}
