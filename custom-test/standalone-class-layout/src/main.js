import { Base } from "./base.js";
import { print } from "jayess:console";

class Round extends Base {
  points = this.points + 4;
  static points = "ready";
}

function main() {
  const instance = new Round();
  const alias = instance;
  alias["points"] = alias.points;
  if (Round.points !== "ready" || alias.points !== 23) { return 1; }
  const total = alias.points + Base.points;
  print(total);
  return total;
}
