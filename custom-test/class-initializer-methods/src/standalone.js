class Counter {
  points = 19;
  total = this["increase"](23);

  increase(delta) {
    this.points = this.points + delta;
    return this.points;
  }
}

class Callbacks {
  make = (value) => () => value;
}

class InheritedCallback extends Callbacks {
  read = this.make(42);
}

export function standalone() {
  const counter = new Counter();
  const callbacks = new InheritedCallback();
  return counter.points === 42 && counter.total === 42 && callbacks.read() === 42;
}
