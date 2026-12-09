export class Base {
  static score = 10;
  static tracker = 17;
  static #offset = 1;

  static measure(input) {
    return this.score + input + this.#offset;
  }
}
