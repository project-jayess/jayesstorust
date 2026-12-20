class InitialValue {
  start() { return 20; }
}

export partial(class Counter extends InitialValue {
  #value = 0;
  constructor() {
    super();
    this.#value = super.start();
  }
});
