import { print } from "jayess:console";
import { Counter } from "./counter.js";

function main() {
  const counter = new Counter();
  const value = counter.add(22);
  print(value);
  return value === 42 ? 0 : 1;
}
