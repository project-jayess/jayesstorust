import { print } from "jayess:console";

function main() {
  var score = 0;
  for (var n = 0; n < 4; n = n + 1) {
    try {
      try {
        if (n === 0) { continue; }
        if (n === 1) { throw "skip"; }
        if (n === 2) { break; }
        return 4;
      } finally {
        score = score + 1;
      }
    } catch (message) {
      if (message === "skip") { continue; }
    } finally {
      score = score + 10;
    }
    return 1;
  }
  switch (score) {
    case 33:
      try { break; } finally { score = score + 8; }
    default:
      return 2;
  }
  do {
    try { return 3; } finally { score = score + 1; continue; }
  } while (score < 42);
  while (true) {
    try { break; } catch (message) { return 5; }
  }
  print(score);
  return score;
}
