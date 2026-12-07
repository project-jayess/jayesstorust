import { print } from "jayess:console";

function* scores(state) {
  const value = 20;
  yield value;
  {
    var value = state.next;
    yield value;
    {
      const value = 2;
      yield value;
    }
    value = value + 1;
    yield value;
  }
  yield value;
}

function main() {
  const state = { next: 99 };
  const iterator = scores(state);
  for (const item of iterator) {
    if (item !== 20) { return 1; }
    break;
  }
  state.next = 10;
  const expected = [10, 2, 11, 20];
  var index = 0;
  for (const item of iterator) {
    if (item !== expected[index]) { return 2; }
    index = index + 1;
  }
  if (index !== 4) { return 3; }
  print(42);
  return 42;
}
