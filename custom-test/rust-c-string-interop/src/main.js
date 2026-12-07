import { echo, reverse, shared, invalid } from "rust:native-text";
import { fromArray, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  if (echo("é") !== "é" || echo("") !== "" || echo(null) !== null) { return 1; }
  if (shared("終") !== "終") { return 2; }

  var count = 0;
  for (const item of reverse(["é", null, "終"])) {
    if (item !== (count === 0 ? "終" : count === 1 ? null : "é")) { return 3; }
    count++;
  }
  if (count !== 3) { return 4; }

  try {
    echo(toUtf8(fromArray([65, 0, 66])));
    return 5;
  } catch (message) {
    if (message !== "Rust C string input contains a NUL byte") { return 6; }
  }
  try {
    invalid();
    return 7;
  } catch (message) {
    if (message !== "Rust C string result is not UTF-8") { return 8; }
  }
  print(42);
  return 42;
}
