const base = 17;
var allocations = 0;

function allocate(start) {
  allocations = allocations + 1;
  return { value: start + allocations };
}

export class Score {
  stats = allocate(base);
  shared = this.stats;
  double = (points) => points * 2;
  initial = base + this.double(2);
  label = 0;

  constructor(base = 0) {
    this.label = base;
  }
}
