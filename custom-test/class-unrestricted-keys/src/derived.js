import { Score, name } from "./base.js";

export class Derived extends Score {
  [name("extra")] = 23;
  viaSuper(member, amount) { return super[member](amount); }
  static viaSuper(member, amount) { return super[member](amount); }
}
