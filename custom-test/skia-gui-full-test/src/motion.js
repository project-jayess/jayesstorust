import * as canvas from "jayess:canvas";
import { millis } from "jayess:time";
import { Hint } from "./layout.js";

export function MotionPad({ state }) {
  return <group x="14" y="150" w="447" h="94">
    <rectangle id="motion-pad" w="447" h="51" fill="#e4f2f1" corners="6"
      font-color="#15474b" font-family="qa-ui" font-size="15" focusable={true}
      onHover={(event, surface) => {
        const entered = event.type === "mouseover";
        canvas.setAttribute(surface, "motion-pad", "fill", entered ? "#bcdfdc" : "#e4f2f1");
        state.note = entered ? "Pointer entered the motion pad" : "Pointer left the motion pad";
      }}
      onClick={(event, surface) => {
        state.motionStart = millis();
        state.note = "Click scheduled a frame animation";
        canvas.requestSceneFrame(surface, "motion-dot", 0);
      }}
      onDrag={(event) => { state.note = `Drag position ${event.x ?? 0}, ${event.y ?? 0}`; }}
      onFocus={() => { state.note = "Motion pad focused"; }}
      onBlur={() => { state.note = "Motion pad lost focus"; }}
      onKeyDown={(event) => { state.note = `Motion pad key ${event.key ?? ""}`; }}>Hover, click, or drag here</rectangle>
    <ellipse id="motion-dot" x="12" y="37" w="10" h="10" fill="#11706e" pointer-events="none"
      onFrame={(event, surface) => {
        if (state.motionStart !== 0) {
          const elapsed = millis() - state.motionStart;
          const progress = elapsed >= 700 ? 1 : elapsed / 700;
          canvas.setAttribute(surface, event.targetId, "x", `${12 + progress * 412}`);
          if (progress < 1) { canvas.requestSceneFrame(surface, event.targetId, 16); }
          else { state.motionStart = 0; }
        }
      }}/>
    <Hint y={60} w={447}>Click to move the dot. Drag outside the pad to check pointer capture.</Hint>
  </group>;
}
