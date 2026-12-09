export class Counter {
  static #total = 16;
  static {
    this.#add(3);
  }
  static initial = Counter.#total;

  static #add(points) {
    Counter.#total = this.#total + points;
    return this.#total;
  }

  static *advance() {
    this.#total = this.#total + ((yield "points") ?? 20);
    return this.#add((yield "extra") ?? 3);
  }

  read() {
    return Counter.#total;
  }
}
