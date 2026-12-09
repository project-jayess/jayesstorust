var visits = 0;

export function methodCalls() { return visits; }

export class Base {
  #score = { total: 19 };
  initial = this.adjust(19);
  before = 0;

  constructor() {
    this.before = this.#score.total;
  }

  adjust(delta) {
    visits = visits + 1;
    const score = this.#score;
    score.total = score.total + delta;
    return score;
  }
}
