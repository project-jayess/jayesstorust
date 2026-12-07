import { print } from "jayess:console";

function pick(index) {
  if (index < 0) {
    return null;
  }
  return index === 0 ? "items" : 20;
}

function main() {
  const entries = [22, "missing", null];
  const first = 0;
  const outside = 9;
  const fields = { title: "items", available: false };
  const flag = "available";
  var selected = pick(0);
  selected = entries[first];
  const result = entries[outside] ?? 42;
  if (selected === 22 && pick(1) === 20 && fields[flag] === false && result === 42) {
    print(result);
    return 42;
  }
  return 0;
}
