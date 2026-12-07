import { boxed, copy_on_write, ordered_paths, shared_paths } from "rust:native-paths";
import { print } from "jayess:console";

function main() {
  if (boxed("./é") !== "./é" || boxed(null) !== null) { return 1; }
  if (copy_on_write("./終") !== "./終") { return 2; }

  var count = 0;
  for (const path of shared_paths(["終", null, "é"])) {
    if (path !== (count === 0 ? "終" : count === 1 ? null : "é")) { return 3; }
    count++;
  }
  if (count !== 3) { return 4; }

  count = 0;
  for (const path of ordered_paths(["é", "a", "é"])) {
    if (path !== (count === 0 ? "a" : "é")) { return 5; }
    count++;
  }
  if (count !== 2) { return 6; }
  print(42);
  return 42;
}
