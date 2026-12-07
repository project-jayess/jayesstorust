import { boxed_os, cow_os, shared_wrappers } from "rust:native-paths";
import { print } from "jayess:console";

function main() {
  if (boxed_os("é") !== "é" || boxed_os(null) !== null) { return 1; }
  if (cow_os("終") !== "終") { return 2; }

  var count = 0;
  for (const text of shared_wrappers(["終", null, "é"])) {
    if (text !== (count === 0 ? "終" : count === 1 ? null : "é")) { return 3; }
    count++;
  }
  if (count !== 3) { return 4; }
  print(42);
  return 42;
}
