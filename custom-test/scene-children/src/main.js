import { map } from "jayess:array";
import { findElement, getPixel, renderScene, savePng } from "jayess:canvas";
import { print } from "jayess:console";

function Panel({ id, children }) {
  return <group id={id} w="48" h="24">{children}</group>;
}

function label(show) {
  return show ? <text y="12" w="48" h="12">A & B</text> : null;
}

function main() {
  const markers = map([{ id: "left", x: 2 }, { id: "right", x: 20 }], ({ id, x }) =>
    <rectangle id={id} x={x} y="2" w="12" h="9" fill="#f00"/>);
  const scene = (<scene w="48" h="24" background="#fff">
    <Panel id="panel">{[markers, label(false), label(true)]}</Panel>
  </scene>);
  const surface = renderScene(scene);
  if (findElement(surface, "right")?.id !== "right" || getPixel(surface, 24, 5)?.green !== 0) {
    return 1;
  }
  if (!savePng(surface, "children.png")) { return 2; }
  print("Nested JSX children rendered in source order.");
  return 42;
}
