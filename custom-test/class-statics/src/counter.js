var order = 1;

export class Counter {
  static score = order;
  static {
    this.score = Counter.score + 2;
    order = 9;
  }
  static initial = this.score + order;
  static doubled = Counter.double();
  score = 0;

  static() {
    return this.score;
  }

  static double() {
    return this.initial * 2;
  }

  static add(Counter) {
    this.score = this.score + Counter;
    return this.score;
  }
}

const after = Counter.score;

export function observed() {
  return after;
}
