var keyOrder = 0;

function mark(digit) {
  keyOrder = keyOrder * 10 + digit;
  return true;
}

export class Score {
  [mark(1) ? "base-points" : "base-points"] = 19;
  initial = this["base-points"];
  static ["key-order"] = keyOrder;

  static {
    this["key-order"] = this["key-order"] + 1;
  }

  [mark(2) ? "add-points" : "add-points"](points) {
    this["base-points"] = this["base-points"] + points;
    return this["base-points"];
  }

  static [mark(3) ? "double" : "double"](points) {
    return points * 2;
  }

  ["#read"]() {
    return 1;
  }

  #read() {
    return this["base-points"];
  }

  read() {
    return this.#read();
  }
}

class Unused {
  [mark(4) ? "visible" : "visible"] = true;
}

export function observedKeys() {
  return keyOrder;
}
