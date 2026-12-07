import { print } from "jayess:console";
import { renderScene, savePng } from "jayess:canvas";

function scene(title, width) {
  return (
    <scene w={width} h="60">
      <rectangle id="panel" font-size="16" w="120" h="48" fill="#246">{title}</rectangle>
    </scene>
  );
}

function main() {
  const result = scene("A & B < C", 120);
  if (!savePng(renderScene(result), "scene.png")) { return 1; }
  print(result);
  return 42;
}
