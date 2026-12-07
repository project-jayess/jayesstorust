import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene width="320" height="180" background="#141f32" layout="none"><group x="16" y="18"><rectangle x="16" y="18" width="256" height="108" fill="#35c9ac"/><ellipse x="96" y="30" width="96" height="84" fill="#ffd777"/></group></scene>';
  const prepared = canvas.parseScene(xml);
  const manual = canvas.create(320, 180);
  const automatic = canvas.renderScene(xml);
  const redrawn = canvas.drawScene(manual, prepared);
  if (redrawn === manual && canvas.width(automatic) === 320
      && canvas.savePng(redrawn, "xml-redrawn.png") && canvas.savePng(automatic, "xml-automatic.png")) {
    print(42);
    return 42;
  }
  return 1;
}
