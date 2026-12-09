export class Base {
  points = 19;
  static published = false;
  static score = 19;

  add(amount) {
    return this.points + amount;
  }

  subtract(amount) {
    return this.points - amount;
  }
}

export class Operations {
  static offset(amount) {
    return amount + 19;
  }

  static double(amount) {
    return amount * 2;
  }
}
