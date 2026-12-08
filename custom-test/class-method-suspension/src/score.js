export class Score {
  total = 0;
  static adjustment = 1;

  constructor(start = 19) {
    this.total = start;
  }

  add(points) {
    this.total = this.total + points;
    return this.total;
  }

  *steps(points = 5) {
    try {
      yield this.total;
      yield this.add(points);
      return this.total;
    } finally {
      this.add(1);
    }
  }

  async bonus(points = this.total - 3) {
    const amount = await Score.offset(points);
    return this.add(amount);
  }

  static async offset(points) {
    return points + this.adjustment;
  }

  static * adjustments() {
    yield this.adjustment;
  }

  async() {
    return this.total;
  }
}
