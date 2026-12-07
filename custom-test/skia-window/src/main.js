import { print } from "jayess:console";
import { show_scene } from "rust:jayess-skia-window-probe";

function main() {
  const result = show_scene();
  print(result);
  return result;
}
