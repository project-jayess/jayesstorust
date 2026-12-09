import { addEventListener, renderScene, setAttribute } from "jayess:canvas";

export function makeScene() {
  const surface = renderScene('<scene w="120" h="64"><rectangle id="first" x="8" y="8" w="32" h="28" fill="#246"/><rectangle id="second" x="58" y="8" w="32" h="28" fill="#246"/></scene>');
  addEventListener(surface, "mouseover", (event, active) => {
    setAttribute(active, event.targetId, "fill", "#f82");
  });
  addEventListener(surface, "mouseout", (event, active) => {
    setAttribute(active, event.targetId, "fill", "#246");
  });
  return surface;
}
