import { path_rows, priorities } from "rust:native-text";
import { print } from "jayess:console";

function main() {
  var count = 0;
  for (const text of priorities(["é", "a", "é"])) {
    if (text !== (count === 0 ? "é" : "a")) { return 1; }
    count++;
  }
  if (count !== 2) { return 2; }
  for (const text of priorities(null)) { return 3; }

  var paths = 0;
  var absent = 0;
  for (const row of path_rows([["./終", null], null, ["é"]])) {
    if (row === null) {
      if (paths !== 2) { return 4; }
      absent++;
    } else {
      for (const path of row) {
        if (path !== (paths === 0 ? "./終" : paths === 1 ? null : "é")) { return 5; }
        paths++;
      }
    }
  }
  if (paths !== 3 || absent !== 1) { return 6; }
  print(42);
  return 42;
}
