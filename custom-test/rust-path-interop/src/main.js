import { echo, buffer_path, reverse, static_path, invalid_path } from "rust:native-paths";
import { print } from "jayess:console";

function main() {
  if (echo("./é/../終") !== "./é/../終" || static_path() !== "é") { return 1; }
  if (buffer_path("終") !== "終" || buffer_path(null) !== null) { return 2; }

  var index = 0;
  for (const entry of reverse(["é", null, "終"])) {
    if (entry !== (index === 0 ? "終" : index === 1 ? null : "é")) { return 3; }
    index++;
  }
  if (index !== 3) { return 4; }

  try {
    if (invalid_path() !== null) { return 5; }
  } catch (message) {
    if (message !== "Rust path result is not UTF-8") { return 6; }
  }
  print(42);
  return 42;
}
