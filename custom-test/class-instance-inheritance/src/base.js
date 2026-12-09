export class Base {
  points = 3;
  ["#offset"] = 5;
  #offset = 2;

  constructor(input = 7) {
    this.points = input;
    this.initialize();
  }

  initialize() {
    this.points = this.points + 1;
  }

  score() {
    return this.points + this.#offset;
  }

  owner() {
    return this;
  }

  *steps() {
    yield this.score();
    return this;
  }
}
