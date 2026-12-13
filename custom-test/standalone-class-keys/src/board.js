var order = 0;
const selected = true ? "score" : "pending";
export const points = "points";
export const report = "report";

function choose(key, step) {
  order = order * 10 + step;
  return key;
}

export class Board {
  [choose(points, 1)] = 18;
  static [choose(report, 2)] = order;
  ["#points"] = 1;
  #points = 2;
  [selected] = 4;

  [choose("add", 3)](delta) {
    return this[points] + this.#points + this["#points"] + delta;
  }
}
