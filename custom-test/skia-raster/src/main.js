import { print } from "jayess:console";
import { render_scene } from "rust:jayess-skia-probe";

function main() {
  const result = render_scene(320, 180);
  if (result === 42) {
    print("Skia rendered skia-scene.png");
  }
  print(result);
  return result;
}
