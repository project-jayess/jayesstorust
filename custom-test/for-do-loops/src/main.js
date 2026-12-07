import { print } from "jayess:console";

function main() {
  var total = 0;
  for (var [index, step] = [0, 2]; index < 6; index++) {
    if (index === 1) { continue; }
    if (index === 5) { break; }
    total = total + index * step;
  }

  var rounds = 0;
  do {
    rounds++;
    if (rounds === 1) { continue; }
    total = total + 12;
  } while (rounds < 3);

  print(total);
  return total;
}
