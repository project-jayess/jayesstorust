import { print } from "jayess:console";

function pick(index, { [index === 0 ? "first" : "second"]: value }) {
  return value ?? 0;
}

function remaining(index, { [(index === 0 ? "first" : null) ?? "second"]: selected, ...rest }) {
  return (selected ?? 0) + (rest.first ?? 0) + (rest.second ?? 0);
}

function main() {
  const select = pick;
  const values = { first: 19, second: 23 };
  const read = (index, { payload: { [index === 0 ? "first" : "second"]: value } }) => value ?? 0;
  const nested = { payload: values };
  if (select(0, values) !== 19 || read(1, nested) !== 23) { return 1; }
  const sum = remaining;
  const logical = (flag, { [(flag ? "first" : "") || "second"]: value }) => value ?? 0;
  const array = ([first, ...rest]) => first + (rest[0] ?? 0);
  if (sum(0, values) !== 42 || sum(1, values) !== 42 || logical(0, values) !== 23 || array([42]) !== 42) { return 2; }
  const result = read(0, nested) + select(1, values);
  print(result);
  return result;
}
