import { print } from "jayess:console";

function main() {
  var total = 0;
  var ticks = 0;
  for (var step = 0; step < 4; step++) {
    if (step === 1) { continue; }
    for (const weight of [1, 2]) {
      if (weight === 2) { break; }
      total = total + step;
    }
  }
  do {
    ticks++;
    if (ticks === 1) { continue; }
    total = total + ticks;
  } while (ticks < 3);
  for (; total < 42;) { total = total + 8; }
  print(total);
  return total;
}
