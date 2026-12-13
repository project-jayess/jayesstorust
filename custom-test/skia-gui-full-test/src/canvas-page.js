import { Button } from "@jayess/gui";
import * as canvas from "jayess:canvas";
import { Hint, Label, Panel } from "./layout.js";

function Shapes({ state }) {
  return <group x="14" y="45" w="450" h="227">
    <rectangle id="gradient-tile" x="7" y="7" w="170" h="83" corners="16 4 20 8"
      fill-gradient="horizontal;#216887;#4db0a6;#e5cf87" shadow="3 6 4 1 rgba(17,56,82,0.37)"
      onHover={(event) => { state.note = `Gradient tile ${event.type}`; }}
      onClick={(event, surface) => {
        const hit = canvas.hitElement(surface, event.x ?? 0, event.y ?? 0);
        state.note = `Hit ${hit?.tag ?? ""} ${hit?.id ?? ""}`;
      }}/>
    <ellipse x="204" y="7" w="64" h="82" opacity="0.86" outline="#21465d" outline-thickness="2"
      fill-gradient="sweep;#72cec3;#f1cb84;#5da8d0;#72cec3"/>
    <semiellipse x="287" y="9" w="70" h="53" fill="#0f6d76"/>
    <capsule x="278" y="67" w="87" h="28" fill="#e6ad62"/>
    <triangle x="381" y="12" w="55" h="76" fill="#307191"/>
    <polygon x="17" y="121" points="(0,14), (38,0), (89,17), (52,57), (10,49)"
      fill="#a9d7db" outline="#1f5772" outline-thickness="3"/>
    <line xy="(110,128)" points="(0,0), (89,58)" outline="#23617e" outline-thickness="3"/>
    <polyline x="209" y="122" points="(0,62), (34,6), (70,29), (97,0)" outline="#d48a30" outline-thickness="4"/>
    <rectangle x="323" y="126" w="29" h="20" points="(0,0), (38,14), (76,28)" corners="4" fill="#5b949c"/>
    <pixel x="401" y="183" fill="#101d2a"/>
    <Label x={8} y={195} w={435}>Geometry, alpha, outlines, gradients, and shadows</Label>
  </group>;
}

function FlowRow({ state }) {
  return <group id="flow-row" x="14" y="316" w="450" h="70" layout="row" align="stretch" justify="space-between" gap="6">
    <rectangle id="flow-first" w="30%" min-width="70" h="56" grow="1" fill="#286789" corners="5"
      font-family="qa-ui" font-size="14" text="30% · grow"/>
    <group id="flow-middle" w="106" h="56" layout="column" justify="center" gap="4">
      <rectangle w="98" h="24" fill="#5a7989" corners="4" font-family="qa-ui" font-size="13">Column</rectangle>
      <rectangle w="98" h="24" fill="#7693a1" corners="4" font-family="qa-ui" font-size="13">Split</rectangle>
    </group>
    <rectangle id="flow-last" w="100" h="56" basis="22%" shrink="1" fill="#126863" corners="5"
      font-family="qa-ui" font-size="14" visible={state.flowVisible}>Basis · shrink</rectangle>
  </group>;
}

export function CanvasPage({ state, theme, backend }) {
  return <group>
    <Panel x={16} w={488} h={538} title="JSX scene geometry">
      <Shapes state={state}/>
      <Label x={14} y={278}>Flex row, percentage sizing, and nested flow</Label>
      <FlowRow state={state}/>
      <Button id="patch-layout" x={14} y={403} w={183} theme={theme} label="Toggle and relayout"
        onClick={() => { state.flowVisible = !state.flowVisible; state.patch = true; }}/>
      <Hint x={14} y={458} w={451} h={62}>Click the gradient tile to inspect its hit result. Toggle the flow tile to test grouped scene edits and layout.</Hint>
    </Panel>
    <Panel x={516} w={492} h={538} title="Off-screen Canvas and fonts">
      <image src="drawing" x="18" y="43" w="456" h="410"/>
      <text x="19" y="468" w="68" h="32" font-family="qa-bitmap" font-color="#136368" font-size="24">QA</text>
      <Label x={88} y={465} w={378}>Packed bitmap and TrueType fonts</Label>
      <Hint x={88} y={493} w={378}>{`GPU raster backend ${backend}. The drawing above includes canvas readback.`}</Hint>
    </Panel>
  </group>;
}
