partial(class Counter {
  add(increase = 1) {
    this.#value = this.#value + increase;
    return this.#value;
  }
});
