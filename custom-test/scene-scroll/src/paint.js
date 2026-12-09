import * as canvas from "jayess:canvas";

export function checkRepaintCounters() {
  const surface = canvas.renderScene(
    '<scene w="70" h="60" background="#fff"><group id="pane" x="4" y="4" w="50" h="40" overflow-y="auto" overflow-x="hidden"><rectangle id="strip" w="30" h="92" fill="#49a"/><rectangle id="stripe" y="30" w="30" h="10" fill="#f00"/></group><rectangle id="status" x="60" y="4" w="6" h="6" fill="#f00"/></scene>');
  canvas.dispatchEvent(surface, { type: "wheel", x: 6, y: 8, deltaY: 8 });
  const stats = canvas.sceneRenderStats(surface);
  if (stats.fullRedraws !== 1 || stats.dirtyRedraws <= 0 || stats.scrollCopies !== 1) {
    throw "renderer did not count dirty work and the scroll copy";
  }
  const copied = canvas.getPixel(surface, 10, 26);
  const exposed = canvas.getPixel(surface, 10, 42);
  if (copied?.red !== 255 || exposed?.red !== 68) { throw "copied area or repainted strip differs"; }
  canvas.setAttribute(surface, "status", "fill", "#0f0");
  if (canvas.sceneRenderStats(surface).fullRedraws !== 2 ||
      canvas.getPixel(surface, 10, 26)?.red !== copied?.red ||
      canvas.getPixel(surface, 10, 42)?.red !== exposed?.red) {
    throw "copied frame differs from the full redraw";
  }
}
