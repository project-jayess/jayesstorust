const start = 19;
var allocations = 0;

function allocate() {
  allocations = allocations + 1;
  return allocations;
}

export class Score {
  total = start;
  number = allocate();

  constructor(start = 0) {
    if (start === 0) { return; }
    this.total = start;
  }

  add(amount) {
    this.total = this.total + amount;
    return this.total;
  }

  addPair(left, right = 0) {
    this.add(left);
    return this.add(right);
  }

  reader() {
    return () => this.total;
  }
}
