export class Score {
  #points = 19;
  static #factor = 2;

  constructor(start = 19) {
    this.#points = start;
  }

  add(points = this.#points) {
    this.#points = this.#points + points;
    return this.#points;
  }

  label(prefix) {
    return `${prefix}:${this.#points}`;
  }

  static scale(value) {
    return value * this.#factor;
  }
}
