export class Score {
  points = 0;
}

class Base {
  static points = 42;
  static startingPoints() { return this.points; }

  #forward(value) { return value; }
  make(value) { return () => this.#forward(value); }
  pass(value) { return value; }
  from(other) { return other.#forward(new Score()); }
}

export class Round extends Base {
  static points = 90;
  pass(value) { return super.pass(value); }
}

export function repeat(depth, score) {
  if (depth <= 0) { return score; }
  return step(depth - 1, score);
}

function step(depth, score) { return repeat(depth, score); }
