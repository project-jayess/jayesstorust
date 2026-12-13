export class Base {
  #amount = 0;
  marker = this.#current() + 0;
  handler = () => 0;
  static shared = 19;
  static #gain = 2;
  static { this.shared = this.shared + this.#gain; }

  constructor(start = 19) {
    this.#amount = start;
    return;
  }

  #current() {
    return this.#amount;
  }

  total(extra = 0) {
    return this.#current() + extra;
  }

  static snapshot() {
    return this.shared;
  }
}
