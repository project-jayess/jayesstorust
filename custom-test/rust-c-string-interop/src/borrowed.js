import { os_buffers, path_buffers, reverse_borrowed } from "rust:native-text";
import { fromArray, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  var count = 0;
  for (const item of reverse_borrowed(["é", null, "終"])) {
    if (item !== (count === 0 ? "終" : count === 1 ? null : "é")) { return 1; }
    count++;
  }
  if (count !== 3) { return 2; }
  for (const item of reverse_borrowed(null)) { return 3; }

  for (const item of os_buffers(["é"])) {
    if (item !== "é") { return 4; }
    count++;
  }
  for (const item of path_buffers(["./終"])) {
    if (item !== "./終") { return 5; }
    count++;
  }
  if (count !== 5) { return 6; }
  try {
    reverse_borrowed(["é", toUtf8(fromArray([0]))]);
    return 7;
  } catch (message) {
    if (message !== "Rust C string input contains a NUL byte") { return 8; }
  }
  print(42);
  return 42;
}
