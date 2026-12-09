import { print } from "jayess:console";
import { Base, methodCalls } from "./base.js";
import { standalone } from "./standalone.js";

class Score extends Base {
  saved = this.#update(2);

  #update(delta) { return this.adjust(delta); }

  adjust(delta) { return super.adjust(delta + 1); }
}

function main() {
  if (!standalone()) { return 1; }
  const score = new Score();
  if (score.before !== 39 || methodCalls() !== 2) { return 2; }
  if (score.saved !== score.initial || score.saved.total !== 42) { return 3; }
  print(score.saved.total);
  return score.saved.total;
}
