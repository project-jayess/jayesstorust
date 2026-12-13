import * as core from "./base.js";
import { sleep } from "jayess:async";

class Score extends core.Base {
  #amount = 1;
  initial = this.total();
  static before = super.snapshot();

  constructor(start = 19) {
    super(start);
  }

  total(extra = 0) {
    return super["total"](extra) + this.#amount;
  }

  later() {
    return () => this.total();
  }

  async totalAsync(extra = 22) {
    await sleep(1);
    return this.total(extra);
  }
}

export class Forward extends Score {}
