import { print } from "jayess:console";

function classify(value) {
  switch (value) {
    default: return 0;
    case 1: return 7;
    case "1": return 14;
  }
}

function main() {
  var score = 0;
  for (var index = 0; index < 3; index++) {
    switch (index) {
      case 0: continue;
      case 1: score = score + 7; break;
      case 2: score = score + 14;
      default: score = 100;
    }
  }
  const selector = score === 21 ? "1" : null;
  const result = score + classify(1) + classify(selector);
  print(result);
  return result;
}
