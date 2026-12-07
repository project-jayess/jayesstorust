import { renderScene, savePng } from "jayess:canvas";
import { print } from "jayess:console";

function Panel({ label, width }) {
  return <rectangle w={width} h="40" fill="#246" corners="8">{label}</rectangle>;
}

function main() {
  const badge = <ellipse x="144" y="8" w="24" h="24" fill="#ea6"/>;
  const xml = <scene w="176" h="48"><Panel label="A & B" width={128}/>{badge}</scene>;
  if (!savePng(renderScene(xml), "components.png")) { return 1; }
  print(xml);
  return 42;
}
