var select = true;
const method = select ? "add" : "remove";
const balance = select ? "points" : "other";

export class Scoring {
  [method](amount) { return amount + 1; }
  static [balance] = 19;
  static [select ? "double" : "halve"](amount) { return amount * 2; }
  static [select ? "next" : "previous"] = (amount) => amount + 1;
}

select = false;

export class InheritedScoring extends Scoring {
  call(name, amount) { return super[name](amount); }
  method(name) { return super[name]; }
  static call(name, amount) { return super[name](amount); }
  static read(name) { return super[name]; }
}
