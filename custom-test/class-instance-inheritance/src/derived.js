import * as base from "./base.js";

export class Derived extends base.Base {
  extra = this.points + this["#offset"];
  #offset = 6;

  constructor(input) {
    super(input);
    this.extra = this.extra + 3;
  }

  initialize() {
    this.points = this.points + 2;
  }

  score() {
    return super["score"]() + this.extra + this.#offset;
  }

  parentOwner() {
    return super.owner;
  }
}

export class Leaf extends Derived {
  constructor(input) {
    super(input);
  }
}

export class Default extends base.Base {}

export class DefaultLeaf extends Default {
  points = this.points + 1;
}
