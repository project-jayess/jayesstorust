class Root {
  static points = 19;

  score(value) {
    return this.points + value + 100;
  }

  text() {
    return "text";
  }

  static rank(value) {
    return this.points + value;
  }

  static blocked() {
    return 0;
  }
}

export class Base extends Root {
  points = 19;
  static points = 20;
  static blocked = 0;

  score(value) {
    return this.points + value;
  }

  static bonus(value) {
    return this.points + value;
  }
}
