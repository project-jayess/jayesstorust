import { print } from "jayess:console";

function finish(state) {
  state.finished = true;
  return "done";
}

function main() {
  const state = { finished: false };
  var first = 18;
  const create = function* () {
    yield first;
    yield 23;
    return finish(state);
  };
  const iterator = create();
  first = 19;
  var total = 0;
  for (const item of iterator) { total = total + item; break; }
  if (total !== 19 || state.finished) { return 1; }
  for (const item of iterator) { total = total + item; }
  if (total !== 42 || !state.finished) { return 2; }
  for (const item of iterator) { return 3; }
  print(total);
  return total;
}
