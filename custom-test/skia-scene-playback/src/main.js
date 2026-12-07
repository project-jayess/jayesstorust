import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="32" h="32"><image id="clip" src="./frames.gif" w="32" h="32" autoplay="true" loopcount="1" startframe="0" endframe="1" starttime="310" endtime="250" duration="280"/></scene>';
  const image = canvas.renderScene(xml);
  const paused = canvas.renderScene('<scene w="32" h="32"><image src="./frames.gif" w="32" h="32" startframe="3" endframe="2"/></scene>');
  const red = canvas.renderScene('<scene w="32" h="32" background="#f00"/>');
  if (!canvas.savePng(image, "initial.png") || !canvas.savePng(paused, "paused.png")) { return 1; }
  if (canvas.tickAnimations(image, 179) || !canvas.tickAnimations(image, 1)) { return 2; }
  if (canvas.setAttribute(image, "clip", "duration", "0")) { return 3; }
  if (canvas.tickAnimations(image, 300) || canvas.tickAnimations(paused, 300)) { return 4; }
  if (!canvas.savePng(image, "finished.png") || !canvas.savePng(red, "red.png")) { return 5; }
  print("Skia XML animation ranges passed");
  return 42;
}
