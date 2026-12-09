import { print } from "jayess:console";
import { editing } from "./editing.js";
import { geometry } from "./geometry.js";

function main() {
  editing();
  geometry();
  print(42);
  return 42;
}
