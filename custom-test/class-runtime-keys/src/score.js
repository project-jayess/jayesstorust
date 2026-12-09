var trace = 0;
var chooseLeft = true;
var initialized = 0;

function key(digit) {
  trace = trace * 10 + digit;
  return chooseLeft;
}

function points() {
  initialized = initialized + 1;
  return 19;
}

class Score {
  static { trace = trace * 10 + 2; }
  [key(1) ? "left" : "right"] = points();
  total = this.left ?? this.right ?? 0;
}

chooseLeft = false;

export class Bonus extends Score {
  [key(3) ? "before" : "after"] = 23;
  result = this.total + (this.before ?? this.after ?? 0);
  static { trace = trace * 10 + 4; }
}

export function state() {
  return trace * 10 + initialized;
}
