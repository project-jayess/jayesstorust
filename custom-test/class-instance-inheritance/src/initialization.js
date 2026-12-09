class Early {
  constructor() {
    this.inspect();
  }

  inspect() {}
}

class Late extends Early {
  amount = 5;

  inspect() {
    return this.amount;
  }
}

export function checksUninitializedRead() {
  try {
    new Late();
  } catch (message) {
    return message === "Class field read before initialization";
  }
  return false;
}
