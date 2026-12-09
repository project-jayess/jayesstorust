import * as base from "./base.js";

export class Derived extends base.Base {
  static original = super["tracker"];
  static score = 19;

  static {
    this.tracker = this.tracker + 2;
    this.score = this.score + 1;
  }

  static total(input) {
    return super["measure"](input) + this.score;
  }

  static *steps() {
    yield super.tracker;
    return super.measure((yield 20) ?? 11);
  }
}

export class Leaf extends Derived {
  static score = 21;
  static ready = super.total(11);
}
