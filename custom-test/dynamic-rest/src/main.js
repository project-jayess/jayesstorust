import { print } from "jayess:console";

var calls = 0;

function key(value) {
  calls++;
  return value;
}

function main() {
  const source = { label: "sample", count: 20, marker: null, score: 21 };
  const { [key("label")]: label, [key("count")]: count, ...rest } = source;
  const { [key("only")]: discarded, ...empty } = { only: 1 };
  const alias = rest;
  alias.score = 22;
  var seen = 0;
  for (const field in rest) {
    if (field === "marker" || field === "score") { seen++; }
  }
  if (label === "sample" && count === 20 && rest.label === null && rest.marker === null
      && !empty && seen === 2 && calls === 3 && source.score === 21) {
    const result = source.count + (rest.score ?? 0);
    print(result);
    return result;
  }
  return 0;
}
