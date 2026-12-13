import { print } from "jayess:console";
import { includes } from "jayess:string";
import { checkInput } from "./iterator.js";
import { repeat, Round, Score } from "./models.js";

function relay(callback) { return callback(); }

class Label { points = ""; }

function checkReassignment() {
  var destination = new Score();
  const change = () => { destination = new Label(); };
  change();
  destination.points = "changed";
  return destination.points === "changed";
}

function checkBrand(round) {
  try {
    round.from(new Score()).points = "unreachable";
    return false;
  } catch (reason) {
    return includes(reason, "Receiver does not belong");
  }
}

function main() {
  const round = new Round();
  const method = round.pass;
  const closed = round.make(method(new Score()));
  const score = repeat(3, relay(closed));
  var alias = score;
  alias.points = Round.startingPoints();
  if (!checkInput() || !checkReassignment() || !checkBrand(round)) { return 1; }
  print(alias.points);
  return alias.points;
}
