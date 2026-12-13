export function choice(value) { return value; }

export function record(text) {
  return text ? { label: "café" } : { score: 42 };
}

export function ambiguous() { return [null]; }
