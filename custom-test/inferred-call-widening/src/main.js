import { label } from "./values.js";
import { print } from "jayess:console";

function main() {
  var status = 42;
  const update = (flag) => {
    status = label(flag === 1);
  };
  if (status !== 42) { return 1; }
  update(1);
  if (status !== "ready") { return 2; }
  update(0);
  if (status !== null) { return 3; }
  print(42);
  return 42;
}
