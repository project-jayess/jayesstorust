import { print } from "jayess:console";

function maybe(enabled) {
  return enabled ? 0 : null;
}

function main() {
  const limits = { count: maybe(false) };
  limits.count = 3;
  var index = 0;
  var total = 0;
  while (index < limits.count) {
    total = total + limits.count;
    index++;
  }
  const row = [maybe(false)];
  row[0] = 11;
  for (var step = 0; step < 2; step++) {
    total = total + row[0];
  }
  total = total + row[0];
  if (total !== 42) { return 1; }
  print(total);
  return 42;
}
