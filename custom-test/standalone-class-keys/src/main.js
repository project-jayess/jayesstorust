import { Board, points, report } from "./board.js";
import { print } from "jayess:console";
import { get } from "jayess:object";

class Round extends Board {
  finish(delta) {
    return super["add"](delta);
  }
}

function main() {
  const first = new Round();
  const finish = new Round().finish;
  const { score, ...fields } = first;
  first[points] = 0;
  if (Board[report] !== 123 || score !== 4 || first.pending !== null || first[points] !== 0) {
    return 1;
  }
  if (first["add"](1) !== 4 || first["#points"] !== 1) { return 2; }
  if (get(fields, points) !== 18 || get(fields, "#points") !== 1) { return 3; }
  const answer = finish(21);
  print(answer);
  return answer;
}
