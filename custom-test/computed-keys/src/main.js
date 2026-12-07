import { print } from "jayess:console";

function main() {
  const counts = { first: 20, second: 1 };
  counts["second"] = 22;
  const key = "second";
  const { [key]: picked = 0 } = counts;
  const { ["first"]: first, ...rest } = counts;
  const selected = rest[key];
  const absent = "missing";
  if (rest[absent] === null && selected === picked) {
    const result = first + picked;
    print(result);
    return result;
  }
  return 0;
}
