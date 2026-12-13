import { print } from "jayess:console";

function score({ base, nested: [first, ...tail], ...record }, [add = base] = [], ...extras) {
  const [last = 0] = extras;
  return () => first + add + last + tail[0] + record.offset;
}

function main() {
  const saved = score({ base: 19, nested: [10, 2], offset: 1 }, null, 10);
  const read = ({ value }, [copy = value] = []) => copy;
  const result = read({ value: saved() });
  print(result);
  return result;
}
