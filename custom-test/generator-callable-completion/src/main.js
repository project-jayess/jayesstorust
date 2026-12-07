import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function main() {
  var total = 19;
  const add = (value) => {
    total = total + value;
    return total;
  };
  const finish = function* () {
    try {
      return add;
    } finally {
      yield 42;
    }
  };
  const generator = finish();
  next(generator);
  next(generator);
  const status = completion(generator, (value) => value * 2);
  const callback = status.value;
  if (!status.done || callback === null || callback !== add) { return 1; }
  if (callback(23) !== 42 || total !== 42) { return 2; }
  const different = completion(generator, (value) => value === 42);
  if (!different.done || different.value !== null) { return 3; }
  print(42);
  return 42;
}
