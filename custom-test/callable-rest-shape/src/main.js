import { print } from "jayess:console";

function total({ first, ...rest }) {
  return first + rest.extra;
}

function main() {
  const add = total;
  const read = ([first, ...rest]) => first + rest[1];
  const computed = (flag, { [flag ? "left" : "right"]: selected, ...rest }) =>
    (selected ?? 0) + (rest.extra ?? 0);
  if (add({ first: 19, extra: 23 }) !== 42 || read([19, 0, 23]) !== 42) { return 1; }
  if (computed(1, { left: 19, right: 20, extra: 23 }) !== 42) { return 2; }
  const shadowed = ({ first, ...rest }) => {
    if (false) {
      const rest = { unused: 99 };
      print(rest.unused);
    }
    return first + rest.extra;
  };
  if (shadowed({ first: 2, extra: 40 }) !== 42) { return 3; }
  print(42);
  return 42;
}
