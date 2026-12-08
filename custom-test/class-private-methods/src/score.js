export class Score {
  total = 0;

  constructor(start = 19) {
    this.total = start;
  }

  #total() {
    return this.total;
  }

  sum(other) {
    const readOther = () => other.#total();
    return this.#total() + readOther();
  }

  #add(points) {
    this.total = this.total + points;
    return this.#total();
  }

  *update(original, replacement) {
    var receiver = original;
    const change = () => {
      receiver = replacement;
      return 23;
    };
    return receiver.#add((yield "argument") ?? change());
  }
}
