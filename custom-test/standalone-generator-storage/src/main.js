import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { includes } from "jayess:string";

var alias = null;

function* read(field) {
  yield 19;
  yield field.score;
}

function* reenter() {
  yield 0;
  const current = alias;
  yield current;
}

function main() {
  const data = { score: 23, cursor: null };
  const source = read(data);
  const first = next(source);
  try { data.cursor = source; return 1; }
  catch (reason) {
    if (!includes(reason, "Cyclic container storage")) { return 2; }
  }
  const second = next(source);
  if (!next(source).done || !completion(source).done) { return 3; }
  data.cursor = source;
  if (data.cursor !== source) { return 4; }

  alias = reenter();
  next(alias);
  try { next(alias); return 5; }
  catch (reason) {
    if (!includes(reason, "Cyclic generator storage") || !completion(alias).done) { return 6; }
  }
  const answer = first.value + second.value;
  print(answer);
  return answer;
}
