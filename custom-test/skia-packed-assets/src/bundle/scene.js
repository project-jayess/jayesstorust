import { packImage as packCanvasImage, packXml, renderScene } from "jayess:canvas";
import { packImage } from "jayess:image";

export function makeScene() {
  const xml = packXml("./scene.xml");
  const tile = packImage("./tile.ppm");
  const copy = packCanvasImage("./tile.ppm");
  return renderScene(xml, { images: { tile, copy } });
}
