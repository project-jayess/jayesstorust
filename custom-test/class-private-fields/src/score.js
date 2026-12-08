var allocations = 0;

function nextStart() {
  allocations = allocations + 1;
  return 16 + allocations;
}

export class Score {
  #start = nextStart();
  total = this.#start + 2;
  #value = this.total;

  read(other) {
    return other.#value;
  }

  add(points) {
    this.#value = this.#value + points;
  }

  *update(original, replacement) {
    var receiver = original;
    const selectReplacement = () => {
      receiver = replacement;
      return 23;
    };
    receiver.#value = this.#value + ((yield "points") ?? selectReplacement());
    return original.#value;
  }
}
