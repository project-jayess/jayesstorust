import { every, filter, find, findIndex, includes, indexOf, map, mutable, push, reduce, some } from "jayess:array";
import { print } from "jayess:console";

function snapshotMap(items, state) {
  const result = map(items, (value, index, original) => {
    if (index === 0) {
      state.same = original === items;
      push(original, 99);
    }
    return value + index;
  });
  return state.same && indexOf(result, 24) === 1 && !includes(result, 101);
}

function queries(shared, useFixed) {
  const source = useFixed ? [null, shared, { score: 0 }] : [];
  const selected = filter(source, (item) => item !== null);
  return find(selected, (item) => item === shared) === shared && find(selected, () => false) === null;
}

function checkedIndex(items, state) {
  return findIndex(items, (value, index) => {
    state.calls = state.calls + 1;
    if (index === 2) { throw "findIndex continued after finding a match"; }
    return value === 23 ? "yes" : "";
  });
}

function fold(total, value, index, original) {
  return total + value + index - indexOf(original, value);
}

function propagatesFailure(items) {
  try {
    every(items, (value) => { if (value === 23) { throw "callback failed"; } return true; });
  } catch (message) {
    return message === "callback failed";
  }
  return false;
}

function main() {
  const items = mutable([19, 23]);
  const state = { same: false, calls: 0 };
  if (!snapshotMap(items, state) || !queries({ score: 42 }, true)) { return 1; }
  if (checkedIndex(items, state) !== 1 || state.calls !== 2) { return 2; }
  if (!some(items, (item) => item === 99) || every(items, (item) => item < 42)) { return 3; }
  if (some([], () => true) || !every([], () => false) || findIndex([], () => true) !== -1) { return 4; }
  if (reduce([], (total) => total, 42) !== 42 || reduce([19, 23], fold, 0) !== 42 || !propagatesFailure(items)) { return 5; }
  print(42);
  return 42;
}
